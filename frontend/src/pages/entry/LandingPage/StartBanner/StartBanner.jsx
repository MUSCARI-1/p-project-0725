import { Link } from "react-router-dom";
import PageContainer from "../../../../components/layout/PageContainer";
import Button from "../../../../components/ui/Button";
import { LANDING } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import illustration from "../../../../assets/landing/cta-illustration.svg";
import styles from "./StartBanner.module.css";

// 페이지 맨 아래에서 눌러도 다음 화면은 맨 위부터 보이게 함.
// 이동(주소 변경)이 끝난 다음에 올려야 랜딩의 뒤로가기 위치가 그대로 남는다.
const scrollToTop = () => setTimeout(() => window.scrollTo(0, 0), 0);

// 마지막 안내: 문구, 버튼, 일러스트
export default function StartBanner() {
  const { start } = LANDING;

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
            <p className={styles.description}>{start.description}</p>
            <Button
              as={Link}
              to={ROUTES.home}
              size="lg"
              className={styles.button}
              onClick={scrollToTop}
            >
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
