import PageLayout from "../../components/layout/PageLayout";
import PageContainer from "../../components/layout/PageContainer";

export default function HomePage() {
  return (
    <PageLayout activeMenu="home">
      <PageContainer>
        <h1>홈</h1>
      </PageContainer>
    </PageLayout>
  );
}
