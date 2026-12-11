import { Link } from "react-router-dom";
import PageContainer from "../../../../components/layout/PageContainer";
import Button from "../../../../components/ui/Button";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { LANDING } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import illustration from "../../../../assets/landing/cta-illustration.svg";
import styles from "./StartBanner.module.css";

// 마지막 안내: 문구, 버튼, 일러스트
export default function StartBanner() {
  const { start } = LANDING;
  const { isLoggedIn, isAuthLoading } = useAuth();

  return (
    <section>
      <PageContainer as="div" className={styles.inner}>
        <div className={styles.banner}>
          <div className={styles.text}>
            <h2 className={styles.title}>
              {start.titleLines.map((line) => (
                <span key={line} className={styles.line}>
                  {line}{" "}
                </span>
              ))}
            </h2>
            {/* 로그인 안내는 로그인 상태에서 숨긴다. 확인 중에는 자리만 잡아 깜빡이지 않게 한다 */}
            {!isLoggedIn && (
              <p
                className={`${styles.description} ${isAuthLoading ? styles.pending : ""}`}
                aria-hidden={isAuthLoading || undefined}
              >
                {start.description}
              </p>
            )}
            <Button as={Link} to={ROUTES.home} size="lg" className={styles.button}>
              {start.button}
            </Button>
          </div>
          <img
            className={styles.illustration}
            src={illustration}
            alt={start.illustrationAlt}
          />
        </div>
      </PageContainer>
    </section>
  );
}
