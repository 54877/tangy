import { Outlet } from "react-router-dom";
import bgi from "../assets/icon_tangy/loginBgi.webp";
import bgiSm from "../assets/icon_tangy/loginBgiSm.webp";
import { LogoTangy } from "../components/LogoTangy/LogoTangy";
import { FlexType } from "../styles/components/flex";
import { Container, Img, LoginContainer } from "./layout.styled";

export function LoginLayout() {
  return (
    <>
      <picture>
        <source media="(max-width: 869px)" srcSet={bgiSm} />
        <Img src={bgi} alt="" />
      </picture>
      <Container>
        <FlexType
          style={{ width: "100%", height: "100vh" }}
          $justify={"flex-end"}
          $gap={"lg"}
        >
          <LoginContainer $justify={"center"} $align={"center"}>
            <FlexType style={{ width: "352px" }} $direction={"column"}>
              <FlexType style={{ width: "100%" }}>
                <LogoTangy type={true} />
              </FlexType>
              <Outlet />
            </FlexType>
          </LoginContainer>
        </FlexType>
      </Container>
    </>
  );
}
