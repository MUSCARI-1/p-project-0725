import { Link } from "react-router-dom";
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
export default function ErrorPage({ onRetry, code = "E-500" }) {
  const handleRetry = onRetry ?? (() => window.location.reload());

  return (
    <PageLayout>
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
              <Button as={Link} to={ROUTES.home} variant="secondary" size="lg">
                {ERROR_PAGE.home}
              </Button>
            </>
          }
        />
        <ErrorHelp code={code} />
      </PageContainer>
    </PageLayout>
  );
}
