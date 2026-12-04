import Header from "../../components/layout/Header";
import PageContainer from "../../components/layout/PageContainer";

export default function LandingPage() {
  return (
    <>
      <Header isLoggedIn={false} activeMenu="intro" />
      <PageContainer>
        <h1>랜딩</h1>
      </PageContainer>
    </>
  );
}
