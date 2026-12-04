import Header from "../../components/layout/Header";
import PageContainer from "../../components/layout/PageContainer";

export default function LoginPage() {
  return (
    <>
      <Header isLoggedIn={false} />
      <PageContainer narrow>
        <h1>로그인</h1>
      </PageContainer>
    </>
  );
}
