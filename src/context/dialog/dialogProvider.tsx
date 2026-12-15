import { useCallback, useMemo, useReducer, type ReactNode } from "react";
import { DeviceDialog } from "../../profile/individual/dialog/device/device";
import { EditDialog } from "../../profile/individual/dialog/edit/editDialog";
import {
  FormDialogContext,
  type BaseDialogData,
  type DialogLayer,
} from "./dialogContext";
import { UpdatePasswordDialog } from "../../profile/individual/dialog/updatePassword/updatePassword";
import { SVDialog } from "../../profile/individual/dialog/sv/sv";
import { MessageDialog } from "../../components/dialog/common/MessageDialog";
import { ImageCropDialog } from "../../components/FileInput/ImageCropDialog";
import { TextInputDialog } from "../../components/dialog/common/TextInputDialog";
import { CourseDetailDialog } from "../../backStage/backStageCourse/courseDetailDialog";
import { CourseDialog } from "../../profile/myCourse/courseDialog";
import { SearchCourseDialog } from "../../MainLayout/searchCourseDialog";
import { FavoriteProvider } from "../favorite/FavoriteProvider";

//context參數
interface Props {
  readonly children: ReactNode;
}

//Reducer分層
interface DialogState {
  first: BaseDialogData | null;
  second: BaseDialogData | null;
  third: BaseDialogData | null;
}

//Reduce Action
type DialogAction =
  | { type: "OPEN_FIRST"; payload: BaseDialogData }
  | { type: "CLOSE_FIRST" }
  | { type: "OPEN_SECOND"; payload: BaseDialogData }
  | { type: "CLOSE_SECOND" }
  | { type: "OPEN_THIRD"; payload: BaseDialogData }
  | { type: "CLOSE_THIRD" };

const dialogReducer = (
  state: DialogState,
  action: DialogAction,
): DialogState => {
  switch (action.type) {
    case "OPEN_FIRST":
      return { ...state, first: action.payload };
    case "CLOSE_FIRST":
      return { ...state, first: null };
    case "OPEN_SECOND":
      return { ...state, second: action.payload };
    case "CLOSE_SECOND":
      return { ...state, second: null };
    case "OPEN_THIRD":
      return { ...state, third: action.payload };
    case "CLOSE_THIRD":
      return { ...state, third: null };
    default:
      return state;
  }
};

// Dialog Provider元件
export function FormDialogProvider({ children }: Props) {
  const [dialogState, dispatch] = useReducer(dialogReducer, {
    first: null,
    second: null,
    third: null,
  });

  const openDialog = useCallback(
    (props: BaseDialogData, layer: DialogLayer) => {
      if (layer === 1) {
        dispatch({ type: "OPEN_FIRST", payload: props });
      } else if (layer === 2) {
        dispatch({ type: "OPEN_SECOND", payload: props });
      } else {
        dispatch({ type: "OPEN_THIRD", payload: props });
      }
    },
    [],
  );
  const closeDialog = useCallback((layer: DialogLayer = 1) => {
    if (layer === 1) {
      dispatch({ type: "CLOSE_FIRST" });
    } else if (layer === 2) {
      dispatch({ type: "CLOSE_SECOND" });
    } else {
      dispatch({ type: "CLOSE_THIRD" });
    }
  }, []);

  const value = useMemo(
    () => ({
      openDialog,
      closeDialog,
      // setLoading,
      firstDialog: dialogState.first,
      secondDialog: dialogState.second,
      thirdDialog: dialogState.third,
    }),
    [
      openDialog,
      closeDialog,
      // setLoading,
      dialogState.first,
      dialogState.second,
      dialogState.third,
    ],
  );

  return (
    <FormDialogContext.Provider value={value}>
      <FavoriteProvider>
        {children}
        {/* --- 第一層 Dialogs --- */}
        {dialogState.first?.type === "EditDialog" && <EditDialog />}
        {dialogState.first?.type === "DeviceDialog" && <DeviceDialog />}
        {dialogState.first?.type === "SVDialog" && <SVDialog />}
        {dialogState.first?.type === "MessageDialog" && <MessageDialog />}
        {dialogState.first?.type === "ImageCropDialog" && <ImageCropDialog />}
        {dialogState.first?.type === "TextInputDialog" && <TextInputDialog />}
        {dialogState.first?.type === "UpdatePasswordDialog" && (
          <UpdatePasswordDialog />
        )}
        {dialogState.first?.type === "CourseDetailDialog" && (
          <CourseDetailDialog />
        )}
        {dialogState.first?.type === "CourseDialog" && <CourseDialog />}
        {dialogState.first?.type === "SearchCourseDialog" && (
          <SearchCourseDialog />
        )}
        {/* --- 第二層 Dialogs --- */}
        {dialogState.second?.type === "MessageDialog" && <MessageDialog />}
        {dialogState.second?.type === "TextInputDialog" && <TextInputDialog />}
        {dialogState.second?.type === "ImageCropDialog" && <ImageCropDialog />}
        {/* --- 第三層 Dialogs --- */}
        {dialogState.third?.type === "MessageDialog" && <MessageDialog />}
      </FavoriteProvider>
    </FormDialogContext.Provider>
  );
}
