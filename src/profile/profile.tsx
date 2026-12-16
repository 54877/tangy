import { FlexType } from "../styles/components/flex";
import { useCallback, useEffect, useRef, useState } from "react";
import { Heading, SpanType } from "../styles/components/span";
import { Flex } from "../components/Input/Input.styled";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import {
  Container,
  ContainerPrimary,
  FlexAbs,
  FlexGray,
  FlexRelative,
  ItemContainer,
  ItemSpan,
  MacContainer,
  MacItemFlex,
  ProfileImg,
  SideBarContainer,
  UserImgButton,
} from "./profile.styled";
import image from "../assets/profile_image.png";
import image2 from "../assets/profile_image2.png";
import image3 from "../assets/icon_tangy/tangy_Icon.webp";
import { UserImg } from "../components/UserImg/userImg";
import { useMe } from "../api/common/nav.common";
import { media } from "../styles/helper/media";
import { useMediaQuery } from "@mui/material";
import { Button } from "../components/Button/Button";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useLoadingState } from "../utils/loading/loading.state";
import { LoadingUi } from "../components/loading/loading";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import type { UseUserProps } from "../types/userType";
import type { DeviceProps } from "../types/profileType";
import { profileDetailInit } from "../constants/profile";
import { useDialog } from "../context/dialog/useDialog";
import { selectAndCropImage } from "../utils/file/selectAndCropImage";
import {
  getCourseFormOptions,
  myCourse,
  personal,
  updateUserImage,
} from "../api/profile.api";
import { useLoading } from "../context/loading/useLoading";
import { useUser } from "../context/user/useUser";
import { profileMenuItems } from "../constants/profileMenu";
import type {
  CourseCategoryType,
  MyCourseType,
  TagsListType,
} from "../types/backStageType";
import type { OptionItem } from "../types/selectType";
import { DialogApiError } from "../utils/apiError";

export const Profile = () => {
  const [userList, setUserList] = useState<UseUserProps>(profileDetailInit);
  const [device, setDevice] = useState<DeviceProps[]>();
  const [myCourseList, setMyCourseList] = useState<MyCourseType[]>();
  const myCourseListNeedsRefresh = useRef(true);
  const myCourseListRequestInFlight = useRef(false);
  const [genderOptions, setGenderOptions] = useState<OptionItem[]>();
  const [courseTags, setCourseTags] = useState<TagsListType[]>([]);
  const [courseCategories, setCourseCategories] = useState<
    CourseCategoryType[]
  >([]);

  const { openDialog } = useDialog();
  const { loading } = useLoading();
  const {
    user,
    setUser,
    setSelectedProfileImage,
    selectedProfileImage,
    profileImageUrl,
  } = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const isTablet = useMediaQuery(`${media.xsLg}`);
  const isMac = useMediaQuery(`${media.sm}`);
  const initialSlide = profileMenuItems.findIndex((item) =>
    location.pathname.endsWith(`/${item.url}`),
  );
  const { getMe } = useMe();
  useEffect(() => {
    void getMe();
  }, []);

  //個人資料與登入裝置 API
  const loadPersonalData = useCallback(async () => {
    try {
      const res = await personal();
      const data = res.data.dataSet;
      setUser((currentUser) => ({
        ...currentUser,
        userName: data.userDate.userName,
      }));
      setUserList(data.userDate);
      setDevice(data.deviceDate);
      setGenderOptions(data.genderSelect);
      return data;
    } catch (error) {
      DialogApiError(error, openDialog, 1);
      return undefined;
    }
  }, [openDialog, setUser]);

  useEffect(() => {
    void (async () => {
      await loadPersonalData();
    })();
  }, [loadPersonalData]);

  //我的課程API
  const loadMyCourseList = useCallback(async () => {
    try {
      const response = await myCourse();
      return response.data.dataSet;
    } catch (error) {
      DialogApiError(error, openDialog, 1);
      return undefined;
    }
  }, [openDialog]);

  //標記我的課程資料需要在下次進入頁面時更新
  const invalidateMyCourseList = useCallback(() => {
    myCourseListNeedsRefresh.current = true;
    setMyCourseList(undefined);
  }, []);

  //更新我的課程 State
  const refreshMyCourseList = useCallback(async () => {
    if (myCourseListRequestInFlight.current) return;
    myCourseListRequestInFlight.current = true;
    const data = await loadMyCourseList();
    if (data !== undefined) {
      setMyCourseList(data);
      myCourseListNeedsRefresh.current = false;
    }
    myCourseListRequestInFlight.current = false;
  }, [loadMyCourseList]);

  useEffect(() => {
    const isMyCoursePage = location.pathname.endsWith("/myCourses");
    if (isMyCoursePage && myCourseListNeedsRefresh.current) {
      void refreshMyCourseList();
    }
  }, [location.pathname, refreshMyCourseList]);

  //創建課程section List Api
  useEffect(() => {
    let cancelled = false;

    const fetchCourseFormOptions = async () => {
      try {
        const response = await getCourseFormOptions();
        if (cancelled) return;

        const options = response.data.dataSet;
        setCourseTags(options.tags ?? []);
        setCourseCategories(options.categories ?? []);
      } catch (error) {
        if (!cancelled) DialogApiError(error, openDialog, 1);
      }
    };

    void fetchCourseFormOptions();
    return () => {
      cancelled = true;
    };
  }, [openDialog]);

  const editImgOnClick = () => {
    selectAndCropImage({
      openDialog,
      allowedTypes: ["image/jpeg", "image/png", "image/webp"],
      allowedExtensions: ["jpg", "jpeg", "png", "webp"],
      cropAspectRatio: 1,
      cropRadius: "50%",
      onComplete: setSelectedProfileImage,
    });
  };

  useEffect(() => {
    if (!selectedProfileImage) {
      return;
    }
    const updateUserImageApi = async () => {
      loading(1).start();
      try {
        if (!selectedProfileImage) {
          return;
        }
        await updateUserImage(selectedProfileImage);

        await getMe(true);
      } catch (err) {
        setSelectedProfileImage(null);
        await getMe(true);
        openDialog(
          {
            type: "MessageDialog",
            title: "系統訊息",
            fileErrorMessage: "系統異常請稍後嘗試",
          },
          1,
        );
        console.log(err);
      } finally {
        void loading(1).stop();
      }
    };

    void updateUserImageApi();
  }, [selectedProfileImage]);

  return (
    <>
      <MacContainer $align={"stretch"}>
        {/* mac sideBar */}
        {isMac && (
          <SideBarContainer $align={"stretch"}>
            <Flex $direction="column" $justify={"flex-start"}>
              {/* item */}
              <MacItemFlex $direction="column">
                {profileMenuItems.map((item) => {
                  const isActive = location.pathname.endsWith(`/${item.url}`);

                  return (
                    <ItemContainer
                      $activeIndex={isActive}
                      $justify="flex-start"
                      key={item.url}
                      onClick={() => navigate(item.url)}
                    >
                      <ItemSpan
                        $shade={isActive ? 950 : 500}
                        $type="label"
                        $size="md"
                      >
                        {item.label}
                      </ItemSpan>
                    </ItemContainer>
                  );
                })}
              </MacItemFlex>
              {/* 探索課程 */}
              <Flex style={{ padding: "16px" }}>
                <FlexGray $direction={"column"}>
                  <img style={{ width: "60px" }} src={image3} alt="" />

                  <Flex $direction={"column"} $align={"center"}>
                    <Heading $size={"xs"}>不知道學什麼?</Heading>
                    <Flex $align={"center"} $direction={"column"} $gap={"none"}>
                      <SpanType $size={"xs"} $shade={500}>
                        探索學習路徑
                      </SpanType>
                      <SpanType $size={"xs"} $shade={500}>
                        你的課程組合!
                      </SpanType>
                    </Flex>
                    <Button
                      style={{
                        fontSize: "12px",
                      }}
                      onClick={() => {
                        void navigate("/course");
                      }}
                      icon_right={
                        <ArrowForwardIcon
                          style={{ width: "16px", height: "16px" }}
                        />
                      }
                      text={"探索學習"}
                    />
                  </Flex>
                </FlexGray>
              </Flex>
            </Flex>
          </SideBarContainer>
        )}

        <Flex
          style={{ flex: 1, minWidth: 0 }}
          $direction={"column"}
          $gap={"none"}
          $justify={"flex-start"}
        >
          <Container>
            {/* userBanner */}
            <FlexRelative $direction={"column"} $gap={"none"}>
              <ProfileImg
                style={{
                  height: "40vh",
                }}
                src={image}
              />
              <FlexAbs $gap={"none"} $direction={"column"}>
                <Container
                  style={{ flex: 1 }}
                  $direction={"column"}
                  $align={"flex-start"}
                >
                  <UserImgButton
                    disabled={useLoadingState(1)}
                    onClick={editImgOnClick}
                    text={
                      <>
                        <UserImg
                          imageUrl={
                            profileImageUrl.length > 0
                              ? profileImageUrl
                              : user.imageUrl
                          }
                          width="clamp(120px, 12vw, 140px)"
                          height="clamp(120px, 12vw, 140px)"
                        />

                        <EditOutlinedIcon className="edit-icon" />
                      </>
                    }
                  />

                  <FlexType>
                    <SpanType $type={"label"}>Hi, </SpanType>
                    <SpanType $type={"label"}>
                      {useLoadingState(0) ? (
                        <LoadingUi type={"spinner"} />
                      ) : (
                        user.userName
                      )}
                    </SpanType>
                  </FlexType>
                  <FlexType
                    $direction={"column"}
                    $gap={"none"}
                    $align={"flex-start"}
                  >
                    <SpanType $type={"label"}>學習讓自己更強大，</SpanType>
                    <SpanType $type={"label"}>碳吉與你一起成長!</SpanType>
                  </FlexType>
                </Container>
                {/* item */}
                {!isMac && (
                  <Swiper
                    initialSlide={Math.max(initialSlide, 0)}
                    slidesPerView={4}
                    style={{
                      width: "100%",
                      minWidth: 0,
                      backgroundColor: "white",
                      borderRadius: "16px",
                      boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.15)",
                      borderBottom: "1px solid #ccd1d5",
                    }}
                    breakpoints={{
                      0: {
                        slidesPerView: 3,
                      },
                      500: {
                        slidesPerView: 4,
                      },
                      620: {
                        slidesPerView: 5,
                      },
                    }}
                  >
                    {profileMenuItems.map((item) => {
                      const isActive = location.pathname.endsWith(
                        `/${item.url}`,
                      );

                      return (
                        <SwiperSlide key={item.url}>
                          <ItemContainer
                            $activeIndex={isActive}
                            $justify="center"
                            onClick={() => {
                              void navigate(item.url);
                            }}
                          >
                            <ItemSpan
                              style={{ padding: "8px 0" }}
                              $shade={isActive ? 950 : 500}
                            >
                              {item.label}
                            </ItemSpan>
                          </ItemContainer>
                        </SwiperSlide>
                      );
                    })}
                  </Swiper>
                )}
              </FlexAbs>
            </FlexRelative>
          </Container>

          <ContainerPrimary>
            <Outlet
              context={{
                userList,
                setUserList,
                device,
                setDevice,
                genderOptions,
                loadPersonalData,
                myCourseList,
                refreshMyCourseList,
                invalidateMyCourseList,
                courseTags,
                courseCategories,
              }}
            />
          </ContainerPrimary>
        </Flex>
      </MacContainer>

      {!isMac && (
        <>
          {/* 邀請好友一起學習 */}
          <Container>
            <FlexRelative $direction={"column"} $gap={"none"}>
              <ProfileImg
                style={{ height: isTablet ? "25vh" : "20vh" }}
                src={image2}
              />
              <FlexAbs
                style={{ padding: "0 16px" }}
                $align={"flex-start"}
                $direction={"column"}
              >
                <Heading style={{ color: "white" }}>邀請好友一起學習</Heading>
                <SpanType style={{ color: "white" }}>
                  一起成長,獲得獎勵!
                </SpanType>
              </FlexAbs>
            </FlexRelative>
          </Container>
          {/* 不知道學甚麼 */}
          <Flex style={{ padding: "16px" }}>
            <FlexGray>
              <img style={{ width: "80px" }} src={image3} alt="" />

              <Flex $direction={"column"} $align={"flex-start"}>
                <Heading $size={"sm"}>不知道學什麼?</Heading>
                <Flex $align={"flex-start"} $direction={"column"} $gap={"none"}>
                  <SpanType $shade={500}>探索學習路徑，找到最適合</SpanType>
                  <SpanType $shade={500}>你的課程組合!</SpanType>
                </Flex>
                <Button
                  onClick={() => {
                    void navigate("/course");
                  }}
                  icon_right={<ArrowForwardIcon />}
                  text={"探索學習路徑"}
                />
              </Flex>
            </FlexGray>
          </Flex>
        </>
      )}
    </>
  );
};
