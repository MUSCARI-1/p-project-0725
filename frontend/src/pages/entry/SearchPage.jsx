import Header from "../../components/layout/Header";
import PageContainer from "../../components/layout/PageContainer";

export default function SearchPage() {
  return (
    <>
      <Header isLoggedIn={false} />
      <PageContainer>
        <h1>검색</h1>
      </PageContainer>
    </>
  );
}
