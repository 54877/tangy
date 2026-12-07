import { ImageIcon, PlayCircle } from "lucide-react";
import { Button as MuiButton, FormHelperText } from "@mui/material";
import {
  Actions,
  Container,
  Fields,
  Form,
  Intro,
  Section,
  SectionHead,
} from "./createCourse.styled";
import { useInformation } from "../../utils/information";
import { Heading, SpanType } from "../../styles/components/span";
import { FromInput } from "../../components/Input/Input";
import { FromFileInput } from "../../components/FileInput/FromFileInput";
import { Button } from "../../components/Button/Button";
import { FromRichText } from "../../components/RichText/RichText";
import type { CoursePayload } from "../../types/createCourseType";
import { sanitizeCourseContent } from "../../utils/sanitizeHtml";
import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Flex } from "../../components/Input/Input.styled";
import { DescriptionTitle } from "../../components/dateTime/dateTime.style";
import { useLoading } from "../../context/loading/useLoading";
import {
  completeMediaUpload,
  createCourse,
  getMediaUploadStatus,
  getUploadToken,
} from "../../api/profile.api";
import { DialogApiError } from "../../utils/apiError";
import type { FormError } from "../../types/errorType";
import { LoadingUi } from "../../components/loading/loading";
import { useLoadingState } from "../../utils/loading/loading.state";
import { formValidate } from "../../utils/formValidate";
import MultiSelectDropdown from "../../components/TagSelector/MultiSelectDropdown";
import { FormSelect } from "../../components/select/FromSelect";
import type {
  CourseCategoryType,
  TagsListType,
} from "../../types/backStageType";
import { useDialog } from "../../context/dialog/useDialog";
import { uploadStandardVideo } from "../../utils/uploadTusVideo";

type CourseFormOptionsContext = {
  courseTags: TagsListType[];
  courseCategories: CourseCategoryType[];
  invalidateMyCourseList: () => void;
};

const initialCourse: CoursePayload = {
  title: "",
  teacher: "",
  rating: "5",
  studentCount: "0",
  duration: "",
  content: "",
  price: "",
  originalPrice: "",
  categoryKey: "",
  tagsKey: [],
  image: null,
  videos: [],
  videoIds: "",
};

export function CreateCourse() {
  const {
    courseTags: tagList,
    courseCategories: categoryList,
    invalidateMyCourseList,
  } = useOutletContext<CourseFormOptionsContext>();
  const { information, handleOnChange, setInformation } =
    useInformation<CoursePayload>(initialCourse);
  const { loading } = useLoading();
  const [err, setErr] = useState<FormError<CoursePayload>>({});
  const isLoading = useLoadingState(3);
  const { openDialog } = useDialog();
  const [additionalVideos, setAdditionalVideos] = useState<File[]>([]);

  //組合VIDEOS
  const handleAdditionalVideosChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selectedFiles.length === 0) return;

    const introVideo = information.videos[0];
    if (!introVideo) return;

    const remainingSlots = Math.max(0, 10 - information.videos.length);
    const nextFiles = selectedFiles.slice(0, remainingSlots);
    const nextAdditionalVideos = [...additionalVideos, ...nextFiles];
    setAdditionalVideos(nextAdditionalVideos);
    setInformation((current) => ({
      ...current,
      videos: [current.videos[0], ...nextAdditionalVideos],
    }));
    if (nextFiles.length < selectedFiles.length) {
      setErr((current) => ({
        ...current,
        videos: "課程影片總數最多為10個（包含課程介紹影片）",
      }));
    } else {
      setErr((current) => ({ ...current, videos: undefined }));
    }
  };

  //移除指定VIDEO
  const removeAdditionalVideo = (index: number) => {
    const nextAdditionalVideos = additionalVideos.filter(
      (_, fileIndex) => fileIndex !== index,
    );
    setAdditionalVideos(nextAdditionalVideos);
    setInformation((current) => ({
      ...current,
      videos: [current.videos[0], ...nextAdditionalVideos],
    }));
  };

  //等待影片驗證完成
  const waitForMediaUploadReady = async (uploadIds: string[]) => {
    const pollIntervalMs = 2000;
    const timeoutMs = 10 * 60 * 1000;
    const deadline = Date.now() + timeoutMs;

    const poll = async (): Promise<void> => {
      if (Date.now() >= deadline) {
        throw new Error("影片驗證逾時，請稍後重新查詢或重新上傳");
      }

      const res = await getMediaUploadStatus(uploadIds);

      const uploads = res.data.dataSet.uploads as {
        uploadId: string;
        status: string;
        errorMessage?: string | null;
      }[];

      const failedUpload = uploads.find((upload) => upload.status === "FAILED");
      if (failedUpload) {
        throw new Error(
          failedUpload.errorMessage || "影片驗證失敗，請重新上傳",
        );
      }
      const currentStatuses = uploadIds.map(
        (uploadId) =>
          uploads.find((upload) => upload.uploadId === uploadId)?.status,
      );

      if (currentStatuses.every((status) => status === "READY")) return;

      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
      return poll();
    };

    return poll();
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();

    const payload = {
      ...information,
      content: sanitizeCourseContent(information.content),
    };

    formValidate<CoursePayload>({
      information,
      fields: [
        "title",
        // "teacher",
        // "content",
        // "price",
        // "originalPrice",
        // "categoryKey",
        //"image",
        // "videos",
      ],
      setErr,
      fn: () => getUploadTokenApi(payload),
    });
  };

  //影片API
  const getUploadTokenApi = async (payload: CoursePayload) => {
    const videos = payload.videos;
    loading(3).start();

    try {
      const res = await getUploadToken(videos);
      const uploadTokens = res.data.dataSet.uploads;
      if (uploadTokens.length !== videos.length) {
        throw new Error("取得的影片上傳授權數量不正確");
      }

      //上傳檔案
      const standardVideos: File[] = [];
      const standardUploadTokens: typeof uploadTokens = [];
      for (const [index, uploadToken] of uploadTokens.entries()) {
        if (uploadToken.method === "standard") {
          standardVideos.push(videos[index]);
          standardUploadTokens.push(uploadToken);
        } else {
          throw new Error(`不支援的影片上傳方式：${uploadToken.method}`);
        }
      }
      if (standardUploadTokens.length > 0) {
        await uploadStandardVideo(standardVideos, standardUploadTokens);
      }

      const uploadIds = uploadTokens.map(
        ({ uploadId }: { uploadId: string }) => uploadId,
      );
      //通知後端上傳完畢將驗證流程丟入worker
      const videoState = await completeMediaUpload(uploadIds);
      const data = videoState.data.dataSet;
      const videoResults = data.uploads;
      if (videoResults.length !== uploadIds.length) {
        throw new Error("影片上傳完成回應數量不正確");
      }

      if (
        videoResults.some(
          ({ status }: { status: string }) => status === "FAILED",
        )
      ) {
        throw new Error(data.errorMessage || "影片驗證失敗，請重新上傳");
      }

      if (
        videoResults.some(
          ({ status }: { status: string }) => status !== "READY",
        )
      ) {
        await waitForMediaUploadReady(uploadIds);
      }

      const info = {
        ...payload,
        videoIds: uploadIds,
      };
      setInformation(info);
      await createCourseApi(info);
    } catch (err) {
      if (err instanceof Error) {
        setErr((current) => ({ ...current, videos: err.message }));
      } else {
        DialogApiError(err, openDialog, 1, setErr);
      }
    } finally {
      await loading(3).stop();
    }
  };

  //創建課程API
  const createCourseApi = async (info: CoursePayload) => {
    try {
      console.log("開始");
      await createCourse(info);
      invalidateMyCourseList();
      setInformation(initialCourse);
      setAdditionalVideos([]);
    } catch (err) {
      console.log("123");
      DialogApiError(err, openDialog, 1, setErr);
    }
  };

  return (
    <Container>
      <Intro>
        <Heading $size={{ xsLg: "lg", lg: "xl" }}>建立新課程</Heading>
        <SpanType $shade={600}>完整填寫課程資料後，即可儲存並上架。</SpanType>
      </Intro>

      <Form onSubmit={handleSubmit}>
        <Section>
          <SectionHead>
            <h2>基本資訊</h2>
            <p>這些內容會顯示在課程卡片與課程頁面。</p>
          </SectionHead>

          <Fields>
            <FromInput
              err={err}
              title="課程名稱"
              required
              fieldKey="title"
              information={information}
              onChange={handleOnChange}
              placeholder="例如：理財新手財務啟蒙之旅"
            />

            <FromInput
              err={err}
              title="講師名稱"
              required
              fieldKey="teacher"
              information={information}
              onChange={handleOnChange}
              placeholder="例如：白老師"
            />

            <FromInput
              err={err}
              title="售價"
              required
              fieldKey="price"
              information={information}
              onChange={handleOnChange}
              inputMode="numeric"
              placeholder="例如：3600"
            />

            <FromInput
              err={err}
              title="原價"
              required
              fieldKey="originalPrice"
              information={information}
              onChange={handleOnChange}
              inputMode="numeric"
              placeholder="例如：5800"
            />
          </Fields>

          <Flex
            $align="flex-start"
            $direction={{ xs: "column", sm: "row" }}
            style={{ marginTop: "20px", gap: "20px" }}
          >
            <FormSelect
              err={err}
              title="課程分類"
              required
              fieldKey="categoryKey"
              information={information}
              onChange={handleOnChange}
              list={categoryList}
              labelKey="CategoryName"
              valueKey="categoryKey"
              defaultName="請選擇課程分類"
            />

            <MultiSelectDropdown
              title="課程標籤"
              required
              fieldKey="tagsKey"
              information={information}
              onChange={handleOnChange}
              options={tagList ?? []}
              labelKey="label"
              valueKey="key"
              err={err}
              maxSelected={3}
            />
          </Flex>
        </Section>

        <Section>
          <FromRichText
            err={err}
            title={
              <SectionHead>
                <h2>
                  課程內容 <span style={{ color: "#FF2D2D" }}>*</span>
                </h2>
              </SectionHead>
            }
            fieldKey="content"
            information={information}
            onChange={handleOnChange}
            placeholder="介紹課程會學到什麼、適合哪些學員，以及課程特色。"
          />
        </Section>

        <Section>
          <SectionHead>
            <h2>課程素材</h2>
            <p>請選擇課程封面圖片、課程介紹影片與課程影片檔案。</p>
          </SectionHead>

          <Flex
            $align="flex-start"
            $direction={{ xs: "column", sm: "row" }}
            $gap="xl"
          >
            <Flex $direction="column" style={{ flex: "1 1 0", minWidth: 0 }}>
              <FromFileInput
                required
                err={err}
                title={
                  <>
                    <ImageIcon size={16} /> 封面圖片
                  </>
                }
                fieldKey="image"
                information={information}
                onChange={handleOnChange}
                accept="image/jpeg,image/png"
                allowedTypes={["image/jpeg", "image/png"]}
                allowedExtensions={["jpg", "jpeg", "png"]}
                preview="image"
              />
              <Flex $direction="column" $gap="sm" style={{ marginTop: 20 }}>
                <Flex
                  $direction="row"
                  $justify="space-between"
                  $align="center"
                  style={{ minHeight: 40 }}
                >
                  <DescriptionTitle>課程影片</DescriptionTitle>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    multiple
                    hidden
                    id="additional-course-videos"
                    onChange={handleAdditionalVideosChange}
                  />
                  <MuiButton
                    type="button"
                    variant="outlined"
                    disabled={
                      !information.videos[0] || information.videos.length >= 10
                    }
                    size="small"
                    onClick={() =>
                      document
                        .getElementById("additional-course-videos")
                        ?.click()
                    }
                  >
                    選擇檔案
                  </MuiButton>
                </Flex>
                {additionalVideos.map((file, index) => (
                  <Flex
                    key={`${file.name}-${file.size}-${index}`}
                    $justify="space-between"
                    $align="center"
                  >
                    <SpanType $size="sm" $shade={900}>
                      {index + 2}) {file.name}
                    </SpanType>
                    <MuiButton
                      type="button"
                      size="small"
                      onClick={() => removeAdditionalVideo(index)}
                    >
                      移除
                    </MuiButton>
                  </Flex>
                ))}
                {err.videos && (
                  <FormHelperText error>{err.videos}</FormHelperText>
                )}
              </Flex>
            </Flex>
            {/* TODO */}
            <Flex $direction="column" style={{ flex: "1 1 0", minWidth: 0 }}>
              <FromFileInput
                required
                err={undefined}
                title={
                  <>
                    <PlayCircle size={16} /> 課程介紹影片
                  </>
                }
                fieldKey="video"
                information={{ video: information.videos[0] ?? null }}
                onChange={(file) => {
                  if (file) {
                    setInformation((current) => ({
                      ...current,
                      videos: [file, ...current.videos.slice(1)],
                    }));
                    return;
                  }

                  setAdditionalVideos((current) => current.slice(1));
                  setInformation((current) => ({
                    ...current,
                    videos: current.videos.slice(1),
                  }));
                }}
                accept="video/mp4,video/webm"
                allowedTypes={["video/mp4", "video/webm"]}
                allowedExtensions={["mp4", "webm"]}
                preview="video"
              />
            </Flex>
          </Flex>
        </Section>

        <Actions>
          <Button
            disabled={isLoading}
            text={isLoading ? <LoadingUi type="button" /> : "儲存課程"}
          />
        </Actions>
      </Form>
    </Container>
  );
}
