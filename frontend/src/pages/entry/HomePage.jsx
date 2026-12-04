import Header from "../../components/layout/Header";
import PageContainer from "../../components/layout/PageContainer";

export default function HomePage() {
  return (
    <>
      <Header isLoggedIn={false} activeMenu="home" />
      <PageContainer>
        <h1>홈</h1>
      </PageContainer>
    </>
  );
}
