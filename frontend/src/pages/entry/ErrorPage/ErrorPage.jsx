import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import StatePanel from "../../../components/ui/StatePanel";
import { ERROR_PAGE } from "../../../utils/labels.js";
import { ROUTES } from "../../../utils/routes.js";
import ErrorHelp from "./ErrorHelp";
import styles from "./ErrorPage.module.css";

// onRetry: 다시 시도를 눌렀을 때 할 일 (없으면 화면을 새로 불러온다)
// code: 문의할 때 알려 줄 오류 코드
// withLayout: false면 헤더·푸터 없이 내용만 그린다 (헤더까지 깨졌을 때의 마지막 수단)
// 버튼은 라우터 없이도 동작하도록 a 태그(홈으로)와 window.location(다시 시도)을 쓴다
export default function ErrorPage({
  onRetry,
  code = "E-500",
  withLayout = true,
}) {
  const handleRetry = onRetry ?? (() => window.location.reload());

  const content = (
    <PageContainer className={styles.page}>
      <StatePanel
        kind="error"
        size="lg"
        title={ERROR_PAGE.title}
        description={ERROR_PAGE.description}
        actions={
          <>
            <Button size="lg" onClick={handleRetry}>
              {ERROR_PAGE.retry}
            </Button>
            <Button as="a" href={ROUTES.home} variant="secondary" size="lg">
              {ERROR_PAGE.home}
            </Button>
          </>
        }
      />
      <ErrorHelp code={code} />
    </PageContainer>
  );

  return withLayout ? <PageLayout>{content}</PageLayout> : content;
}
