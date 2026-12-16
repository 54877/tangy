import { FlexType } from "../styles/components/flex";
import { Federated } from "../components/FederatedLogin/FederatedLogin";
import { FromInput } from "../components/Input/Input";
import { ButtonAuth, LinkAuth } from "../MainLayout/MainLayout.styled";
import { userInit } from "../constants/user";
import { useInformation } from "../utils/information";
import { handleSubmit } from "../utils/formDefault";
import type { UserProps } from "../types/authType";
import { handleApiError } from "../utils/apiError";
import { useEffect, useState } from "react";
import { login, loginSV } from "../api/auth.api";
import { formValidate } from "../utils/formValidate";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth/useAuth";
import { getSafeReturnTo } from "../context/auth/returnTo";
import type { FormError } from "../types/errorType";
import { SpanType } from "../styles/components/span";
import { useLoading } from "../context/loading/useLoading";
import { LoadingUi } from "../components/loading/loading";
import { useLoadingState } from "../utils/loading/loading.state";
import { Flex } from "../components/Input/Input.styled";
import { useUser } from "../context/user/useUser";
import { useMe } from "../api/common/nav.common";

export function LoginPage() {
  const { information, handleOnChange } = useInformation<UserProps>(userInit);
  const [err, setErr] = useState<FormError<UserProps>>({});
  const [state, setState] = useState<boolean>(false);
  const { loading } = useLoading();
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuthToken, isAuthenticated, isAuthLoading } = useAuth();
  const { setUser } = useUser();
  const { getMe } = useMe();

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated) return;
    const returnTo = (location.state as { returnTo?: unknown } | null)?.returnTo;
    void navigate(getSafeReturnTo(returnTo), { replace: true });
  }, [isAuthLoading, isAuthenticated, location.state, navigate]);

  //登入API
  const loginApi = async () => {
    loading(0).start();
    try {
      let res;
      if (state) {
        res = await loginSV(information);
      } else {
        res = await login(information);
      }

      const data = res.data.dataSet;
      if (data?.svType) {
        setState(true);
        return;
      }
      setUser(data?.userDate);
      const token = data?.accessToken;
      if (!token) {
        return;
      }
      setAuthToken(token);
      await getMe();
    } catch (err) {
      handleApiError(err, setErr);
    } finally {
      void loading(0).stop();
    }
  };

  //寄信API
  const sendEmailApi = async () => {
    loading(0).start();
    try {
      await login(information);
      setState(true);
    } catch (err) {
      handleApiError(err, setErr);
    } finally {
      void loading(0).stop();
    }
  };

  const LoginEmail = () => {
    formValidate<UserProps>({
      information,
      fields: ["email", "password"],
      setErr,
      fn: loginApi,
    });
  };

  //表單驗證
  const handleOnclick = () => {
    if (state) {
      formValidate<UserProps>({
        information,
        fields: ["email", "password", "code"],
        setErr,
        fn: loginApi,
      });
      return;
    }
    LoginEmail();
  };

  return (
    <>
      <form onSubmit={handleSubmit} style={{ width: "100%" }}>
        <FlexType $direction={"column"} $gap={"md"} $align={"flex-start"}>
          {!state && (
            <>
              <FromInput
                err={err}
                autoComplete={"username"}
                information={information}
                fieldKey={"email"}
                onChange={handleOnChange}
                title={"Email"}
              />
              <FromInput
                err={err}
                autoComplete={"current-password"}
                type={"password"}
                information={information}
                fieldKey={"password"}
                onChange={handleOnChange}
                title={"密碼"}
                to={"forgot"}
                titleSec={"忘記密碼?"}
              />
            </>
          )}
          {state && (
            <Flex $direction={"column"} $align={"flex-end"}>
              <FromInput
                err={err}
                information={information}
                fieldKey={"code"}
                onChange={handleOnChange}
                title={"驗證碼"}
              />
              <button
                onClick={sendEmailApi}
                disabled={loading(0).isLoading()}
                type="button"
                style={{ flex: "1" }}
              >
                <SpanType
                  $size={"xs"}
                  $shade={900}
                  style={{ textDecoration: "underline" }}
                >
                  請點此重新傳⁠送。
                </SpanType>
              </button>
            </Flex>
          )}
          {err.message && (
            <SpanType $color={"danger"} $size={"xs"} $shade={600}>
              {err.message}
            </SpanType>
          )}
          <ButtonAuth
            onClick={handleOnclick}
            disabled={useLoadingState(0)}
            text={useLoadingState(0) ? <LoadingUi type={"button"} /> : "登入"}
          />
        </FlexType>
      </form>
      <Federated />
      <Flex>
        <LinkAuth
          style={{ color: "black" }}
          to={"register"}
          text={"創建新帳戶?"}
        />
      </Flex>
    </>
  );
}
