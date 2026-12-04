import Header from "../../components/layout/Header";
import PageContainer from "../../components/layout/PageContainer";

export default function NotFoundPage() {
  return (
    <>
      <Header isLoggedIn={false} />
      <PageContainer>
        <h1>페이지를 찾을 수 없습니다</h1>
      </PageContainer>
    </>
  );
}
