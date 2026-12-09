import { useState } from "react";
import styled from "styled-components";
import { Flex } from "../Input/Input.styled";
import { SpanType } from "../../styles/components/span";
import { formatDuration } from "../../utils/Duration";

export type CourseVideoItem = {
  title: string;
  videoUrl: string | null;
  duration: string | null;
};

type CourseVideoListProps = {
  videos: CourseVideoItem[];
};

const VideoPlayer = styled.video`
  width: 100%;
  max-height: 240px;
  margin-top: 8px;
  border-radius: 8px;
  background: #111827;
`;

const VideoTitleButton = styled.button<{ $active: boolean }>`
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 8px 12px;
  border: 0;
  border-radius: 6px;
  background: ${({ $active }) => ($active ? "#e8f0ed" : "transparent")};
  color: ${({ theme, $active }) =>
    $active ? theme.colors.primary[800] : theme.colors.gray[800]};
  cursor: pointer;
  text-align: left;

  &:hover {
    background: #e8f0ed;
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary[600]};
    outline-offset: 2px;
  }
`;

const VideoDuration = styled.span`
  flex: 0 0 auto;
  color: ${({ theme }) => theme.colors.gray[600]};
  font-size: 0.875rem;
`;

export function CourseVideoList({ videos }: CourseVideoListProps) {
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);

  if (videos.length === 0) return null;

  return (
    <Flex
      as="section"
      $direction="column"
      $align="stretch"
      $gap="sm"
      style={{ width: "100%" }}
    >
      <SpanType $type="label" $size="sm" $shade={800}>
        課程影片
      </SpanType>
      <Flex
        as="ul"
        $direction="column"
        $align="stretch"
        $gap="xs"
        style={{ width: "100%", margin: 0, padding: 0, listStyle: "none" }}
      >
        {videos.map((video, index) => (
          <li key={`${video.videoUrl}-${index}`}>
            <VideoTitleButton
              type="button"
              $active={index === activeVideoIndex}
              aria-pressed={index === activeVideoIndex}
              onClick={() => setActiveVideoIndex(index)}
            >
              <span>
                {index + 1}. {video.title || `影片 ${index + 1}`}
              </span>
              <VideoDuration>
                時間：{formatDuration(video.duration ?? "")}
              </VideoDuration>
            </VideoTitleButton>
            {index === activeVideoIndex && video.videoUrl && (
              <VideoPlayer
                key={video.videoUrl}
                src={video.videoUrl}
                controls
                playsInline
                preload="metadata"
              >
                您的瀏覽器不支援影片播放。
              </VideoPlayer>
            )}
          </li>
        ))}
      </Flex>
    </Flex>
  );
}
