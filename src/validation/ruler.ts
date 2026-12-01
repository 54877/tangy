export type ValidatorFn<T> = (value: T[keyof T], title?: string) => string;

//驗證顯示工廠
function requiredString<T>(messageKey: string): ValidatorFn<T> {
  return (value) => {
    if (typeof value !== "string" || !value.trim()) {
      return messageKey;
    }
    return "";
  };
}

function requiredArray<T>(messageKey: string): ValidatorFn<T> {
  return (value) =>
    Array.isArray(value) && value.length > 0 ? "" : messageKey;
}

//長度工廠
function lengthString<T>(
  maxLength: number,
  messageKey: string,
): ValidatorFn<T> {
  return (value) => {
    if (typeof value === "string" && value.length > maxLength) {
      return messageKey;
    }
    return "";
  };
}

//長度規則
const LENGTH_RULES: Partial<Record<string, number>> = {
  email: 100,
  password: 40,
  newPassword: 40,
  oldPassword: 40,
  userName: 20,
  categoryName: 10,
  reviewContext: 100,
  introduction: 200,
  code: 10,
  title: 30,
  teacher: 20,
  price: 10,
  originalPrice: 10,
  videoKey: 47,
  label: 10,
  name: 10,
};

//必填通用規則表
export function getCommonValidators<T>(
  name: keyof T,
  title?: string,
): ValidatorFn<T>[] {
  const key = name as string;

  const map: Record<string, (title?: string) => ValidatorFn<T>[]> = {
    email: () => [requiredString<T>("請輸入email")],
    password: () => [
      requiredString<T>("請輸入密碼"),
      (v) => {
        if (typeof v !== "string" || !v.trim()) {
          return "密碼格式錯誤";
        }

        if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(v)) {
          return "密碼需包含英文大寫、小寫及數字";
        }

        return "";
      },
    ],
    newPassword: () => [
      requiredString<T>("請輸入新密碼"),
      (v) => {
        if (typeof v !== "string" || !v.trim()) {
          return "密碼格式錯誤";
        }

        if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(v)) {
          return "密碼需包含英文大寫、小寫及數字";
        }

        return "";
      },
    ],
    oldPassword: () => [requiredString<T>("請輸入舊密碼")],
    userName: () => [requiredString<T>("請輸入使用者名稱")],
    name: () => [requiredString<T>("請輸入名稱")],
    categoryName: () => [requiredString<T>("不可為空")],
    label: () => [requiredString<T>("不可為空")],
    reviewContext: () => [requiredString<T>("不可為空")],
    code: () => [requiredString<T>("請輸入驗證碼")],

    title: () => [requiredString<T>("請輸入課程標題")],

    teacher: () => [requiredString<T>("請輸入講師名稱")],

    price: () => [
      requiredString<T>("請輸入課程售價"),
      (v) => {
        if (typeof v !== "string") {
          return "請輸入字串";
        }

        if (!/^(0|[1-9]\d*)$/.test(v)) {
          return "只能輸入 0~9 的數字，且不可輸入 0 開頭的數字";
        }
        return "";
      },
    ],

    originalPrice: () => [
      requiredString<T>("請輸入課程原價"),
      (v) => {
        if (typeof v !== "string") {
          return "請輸入字串";
        }

        if (!/^(0|[1-9]\d*)$/.test(v)) {
          return "只能輸入 0~9 的數字，且不可輸入 0 開頭的數字";
        }
        return "";
      },
    ],

    categoryKey: () => [requiredString<T>("請選擇課程分類")],
    tags: () => [requiredArray<T>("請至少選擇一個課程標籤")],
    tagsKey: () => [requiredArray<T>("請至少選擇一個課程標籤")],

    image: () => [
      (v) => {
        if (!(v instanceof File)) {
          return "請選擇課程封面圖片";
        }

        return "";
      },
    ],

    content: () => [
      (v) => {
        if (typeof v !== "string" || !v.trim()) {
          return "請輸入課程內容";
        }

        if (v.length > 7_000_000) {
          return "課程內容不可超過7MB";
        }

        return "";
      },
    ],
    videos: () => [
      (v) => {
        if (!Array.isArray(v) || !(v[0] instanceof File)) {
          return "請選擇課程介紹影片";
        }

        return "";
      },
    ],
  };

  const factory = map[key];

  if (!factory) return [];

  return factory(title);
}

//長度驗證回傳值
export function getLengthValidator<T>(name: keyof T): ValidatorFn<T>[] {
  const maxLength = LENGTH_RULES[name as string];
  if (!maxLength) return [];

  return [lengthString<T>(maxLength, `不可超過${maxLength}個字元`)];
}
