import Header from "../../components/layout/Header";
import PageContainer from "../../components/layout/PageContainer";

export default function SignupPage() {
  return (
    <>
      <Header isLoggedIn={false} />
      <PageContainer narrow>
        <h1>회원가입</h1>
      </PageContainer>
    </>
  );
}
