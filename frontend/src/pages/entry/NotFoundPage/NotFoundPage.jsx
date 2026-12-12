import { Link, useLocation, useNavigate } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import StatePanel from "../../../components/ui/StatePanel";
import { NOT_FOUND } from "../../../utils/labels.js";
import { ROUTES } from "../../../utils/routes.js";
import styles from "./NotFoundPage.module.css";

export default function NotFoundPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // 앞 화면이 없으면(주소창으로 바로 들어온 경우) 홈으로 보낸다
  const goBack = () => {
    if (location.key !== "default") navigate(-1);
    else navigate(ROUTES.home);
  };

  return (
    <PageLayout>
      <PageContainer className={styles.page}>
        <StatePanel
          kind="notFound"
          size="lg"
          actions={
            <>
              <Button as={Link} to={ROUTES.home} size="lg">
                {NOT_FOUND.home}
              </Button>
              <Button variant="secondary" size="lg" onClick={goBack}>
                {NOT_FOUND.back}
              </Button>
            </>
          }
        />
      </PageContainer>
    </PageLayout>
  );
}
