import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";
import Checkbox from "../../components/ui/Checkbox";
import Toggle from "../../components/ui/Toggle";
import ChipSelect from "../../components/ui/ChipSelect";
import Modal from "../../components/ui/Modal";
import LoginPromptModal from "../../components/ui/LoginPromptModal";
import AuthSwitchLink from "../../components/ui/AuthSwitchLink";
import SectionHeader from "../../components/ui/SectionHeader";
import StatePanel from "../../components/ui/StatePanel";
import PageContainer from "../../components/layout/PageContainer";
import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import MobileTabBar from "../../components/layout/MobileTabBar";
import styles from "./ComponentsPage.module.css";

// 개발용: 그릴 때 일부러 오류를 내서 오류 화면(ErrorBoundary)을 확인한다
function Crash() {
  throw new Error("개발용 오류 발생 버튼");
}

const VARIANTS = ["primary", "secondary", "text"];
const SIZES = ["md", "lg"];

// 쇼케이스용 임의 값 (실제 서비스에서는 백엔드 값에 맞춰 바꿀 것)
const JOB_OPTIONS = [
  { value: "employed", label: "재직" },
  { value: "job_seeking", label: "구직 중" },
  { value: "self_employed", label: "자영업" },
  { value: "startup", label: "창업 준비" },
  { value: "etc", label: "기타" },
];
const CATEGORY_OPTIONS = [
  { value: "job", label: "일자리" },
  { value: "housing", label: "주거" },
  { value: "education", label: "교육" },
  { value: "welfare", label: "금융·복지·문화" },
  { value: "participation", label: "참여·기반" },
];

export default function ComponentsPage() {
  const [logoutMessage, setLogoutMessage] = useState("");
  const [isAgreed, setIsAgreed] = useState(false);
  const [isNotifyOn, setIsNotifyOn] = useState(false);
  const [job, setJob] = useState("");
  const [categories, setCategories] = useState([]);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [promptReason, setPromptReason] = useState(null); // save | alarm | null
  const [shouldCrash, setShouldCrash] = useState(false);

  return (
    <>
    <PageContainer className={styles.page}>
      <h1 className={styles.title}>컴포넌트 확인용 화면</h1>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Button</h2>

        <h3 className={styles.subTitle}>variant × size × 상태</h3>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>variant / size</th>
              <th>기본</th>
              <th>disabled</th>
              <th>isLoading</th>
            </tr>
          </thead>
          <tbody>
            {VARIANTS.flatMap((variant) =>
              SIZES.map((size) => (
                <tr key={`${variant}-${size}`}>
                  <th>
                    {variant} / {size}
                  </th>
                  <td>
                    <Button variant={variant} size={size}>
                      버튼
                    </Button>
                  </td>
                  <td>
                    <Button variant={variant} size={size} disabled>
                      버튼
                    </Button>
                  </td>
                  <td>
                    <Button variant={variant} size={size} isLoading>
                      버튼
                    </Button>
                  </td>
                </tr>
              )),
            )}
          </tbody>
        </table>

        <h3 className={styles.subTitle}>Link로 쓴 버튼 (to="/home")</h3>
        <div className={styles.row}>
          {VARIANTS.map((variant) => (
            <Button key={variant} as={Link} to="/home" variant={variant}>
              {variant} 링크
            </Button>
          ))}
          <Button as={Link} to="/home" variant="primary" disabled>
            disabled 링크
          </Button>
          <Button as={Link} to="/home" variant="primary" isLoading>
            로딩 링크
          </Button>
        </div>

        <h3 className={styles.subTitle}>실제 쓰일 예시</h3>
        <div className={styles.row}>
          <Button variant="secondary" size="md">
            로그인
          </Button>
          <Button variant="primary" size="lg">
            내 상황 입력하고 시작하기
          </Button>
          <Button variant="text">회원가입 이동</Button>
          <Button variant="primary" size="lg" isLoading>
            판정 중…
          </Button>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>TextField</h2>
        <div className={styles.fieldList}>
          <TextField label="기본" placeholder="placeholder만 있음" />
          <TextField label="값 입력됨" defaultValue="청년 월세 지원" />
          <TextField
            label="helper 있음"
            placeholder="이메일"
            helper="자주 쓰는 이메일을 입력해 주세요"
          />
          <TextField
            label="error 있음"
            defaultValue="abc"
            error="이메일 형식이 올바르지 않아요"
            helper="이 문구는 보이지 않음"
          />
          <TextField label="disabled" defaultValue="수정할 수 없음" disabled />
          <TextField label='size="md"' size="md" placeholder="높이 md" />
          <TextField
            label="suffix"
            suffix="만 원"
            inputMode="numeric"
            placeholder="연 소득"
          />
          <TextField
            label="multiline (여러 줄)"
            multiline
            placeholder="나이, 거주지역, 소득 등 현재 상황을 알려주세요."
          />
          <TextField
            label="라벨 숨김 (스크린리더용)"
            hideLabel
            placeholder="hideLabel — 화면에는 라벨이 없음"
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Checkbox</h2>
        <div className={styles.fieldList}>
          <Checkbox checked={false} onChange={() => {}} label="꺼짐" />
          <Checkbox checked onChange={() => {}} label="켜짐" />
          <Checkbox checked={false} onChange={() => {}} label="disabled 꺼짐" disabled />
          <Checkbox checked onChange={() => {}} label="disabled 켜짐" disabled />
          <Checkbox
            checked={isAgreed}
            onChange={setIsAgreed}
            label={`눌러서 바뀌는 예시 (${isAgreed ? "켜짐" : "꺼짐"})`}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Toggle</h2>
        <div className={styles.fieldList}>
          <Toggle checked={false} onChange={() => {}} label="꺼짐" />
          <Toggle checked onChange={() => {}} label="켜짐" />
          <Toggle checked={false} onChange={() => {}} label="disabled 꺼짐" disabled />
          <Toggle checked onChange={() => {}} label="disabled 켜짐" disabled />
          <Toggle
            checked={isNotifyOn}
            onChange={setIsNotifyOn}
            label={`알림 받기 (눌러서 바뀌는 예시, ${isNotifyOn ? "켜짐" : "꺼짐"})`}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>ChipSelect</h2>
        <div className={styles.fieldList}>
          <ChipSelect
            label="하나만 고르기"
            options={JOB_OPTIONS}
            value={job}
            onChange={setJob}
          />
          <p>선택된 값: {JSON.stringify(job)}</p>
          <ChipSelect
            label="여러 개 고르기"
            options={CATEGORY_OPTIONS}
            value={categories}
            onChange={setCategories}
            multiple
          />
          <p>선택된 값: {JSON.stringify(categories)}</p>
          <ChipSelect
            label="disabled"
            options={JOB_OPTIONS}
            value="employed"
            onChange={() => {}}
            disabled
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Modal</h2>
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setIsLoginModalOpen(true)}>
            로그인 필요 열기
          </Button>
          <Button variant="secondary" onClick={() => setIsWithdrawModalOpen(true)}>
            회원 탈퇴 확인 열기
          </Button>
          <Button variant="secondary" onClick={() => setPromptReason("save")}>
            로그인 유도 팝업 (save)
          </Button>
          <Button variant="secondary" onClick={() => setPromptReason("alarm")}>
            로그인 유도 팝업 (alarm)
          </Button>
        </div>

        <LoginPromptModal
          isOpen={Boolean(promptReason)}
          onClose={() => setPromptReason(null)}
          reason={promptReason ?? "save"}
        />

        <Modal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          title="로그인하고 저장해 보세요"
        >
          <p className={styles.modalText}>
            관심 정책을 저장하면 마감 전에 알려 드려요.
          </p>
          <div className={styles.modalButtons}>
            <Button
              size="lg"
              className={styles.fullWidth}
              onClick={() => setIsLoginModalOpen(false)}
            >
              로그인
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className={styles.fullWidth}
              onClick={() => setIsLoginModalOpen(false)}
            >
              회원가입
            </Button>
            <Button
              variant="text"
              size="lg"
              className={styles.fullWidth}
              onClick={() => setIsLoginModalOpen(false)}
            >
              다음에 할게요
            </Button>
          </div>
        </Modal>

        <Modal
          isOpen={isWithdrawModalOpen}
          onClose={() => setIsWithdrawModalOpen(false)}
          title="정말 탈퇴할까요?"
        >
          <p className={styles.modalText}>
            탈퇴하면 저장한 정책과 상담 기록이 모두 삭제돼요.
            <br />
            삭제된 정보는 다시 복구할 수 없어요.
            <br />
            계속하려면 비밀번호를 입력해 주세요.
          </p>
          <div className={styles.hiddenLabel}>
            <TextField
              label="비밀번호"
              type="password"
              autoComplete="current-password"
              placeholder="비밀번호"
            />
          </div>
          <div className={styles.modalButtons}>
            <Button
              size="lg"
              className={styles.fullWidth}
              onClick={() => setIsWithdrawModalOpen(false)}
            >
              취소
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className={styles.fullWidth}
              onClick={() => setIsWithdrawModalOpen(false)}
            >
              탈퇴하기
            </Button>
          </div>
        </Modal>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>SectionHeader</h2>
        <div className={styles.fieldList}>
          <SectionHeader title="분야별로 찾기" />
          <SectionHeader
            title="마감 임박 정책"
            description="곧 신청이 마감되는 정책이에요"
          />
          <SectionHeader
            title="AI에게 이런 것도 물어볼 수 있어요"
            moreHref="/chat"
            moreLabel="AI 상담 시작"
          />
          <SectionHeader
            title="최근 등록된 정책"
            moreHref="/search"
            moreLabel="전체 보기"
            hasDivider
          />
          <SectionHeader title="판단 근거" hasDivider />
          <SectionHeader
            as="h3"
            title="AI가 알려 주는 나에게 꼭 맞는 청년 정책 추천 결과와 판단 근거 전체 모음"
            description="긴 제목이 오른쪽 링크와 겹치지 않고 줄바꿈되는지 확인하는 예시예요"
            moreHref="/results"
            moreLabel="전체 보기"
            hasDivider
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>오류 화면 (ErrorBoundary)</h2>
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setShouldCrash(true)}>
            오류 발생
          </Button>
        </div>
        {shouldCrash && <Crash />}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>StatePanel</h2>
        <div className={styles.stateList}>
          <StatePanel
            kind="error"
            title="추천 목록을 불러오지 못했어요"
            actions={<Button variant="secondary">다시 시도</Button>}
          />
          <StatePanel
            kind="empty"
            actions={
              <>
                <Button>조건 수정</Button>
                <Button variant="secondary">AI에게 물어보기</Button>
              </>
            }
          />
          <StatePanel
            kind="error"
            size="lg"
            title="정책 정보를 불러오지 못했어요"
            actions={
              <>
                <Button size="lg">다시 시도</Button>
                <Button variant="secondary" size="lg">
                  홈으로
                </Button>
              </>
            }
          />
          <StatePanel
            kind="notFound"
            size="lg"
            actions={
              <>
                <Button size="lg">홈으로</Button>
                <Button variant="secondary" size="lg">
                  이전 화면
                </Button>
              </>
            }
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>AuthSwitchLink</h2>
        <h3 className={styles.subTitle}>
          주 버튼 아래 보조 링크 줄 (가운데 정렬, 간격 --space-4)
        </h3>
        <div className={`${styles.demoBox} ${styles.authDemo}`}>
          <Button size="lg">로그인</Button>
          <AuthSwitchLink
            prompt="계정이 없나요?"
            linkLabel="회원가입"
            to="/signup"
          />
        </div>
        <div className={`${styles.demoBox} ${styles.authDemo}`}>
          <Button size="lg">가입하기</Button>
          <AuthSwitchLink
            prompt="이미 계정이 있나요?"
            linkLabel="로그인"
            to="/login"
            state={{ from: "/search?q=청년" }}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>PageContainer</h2>
        <PageContainer as="div" className={styles.demoBox}>
          기본 (max-width: var(--size-container))
        </PageContainer>
        <PageContainer as="div" narrow className={styles.demoBox}>
          narrow (max-width: var(--size-container-narrow))
        </PageContainer>
      </section>
    </PageContainer>

    <section className={styles.headerSection}>
      <PageContainer as="div">
        <h2 className={styles.sectionTitle}>Header</h2>
        <h3 className={styles.subTitle}>로그아웃 상태 + activeMenu="home"</h3>
      </PageContainer>
      <Header isLoggedIn={false} activeMenu="home" />

      <PageContainer as="div">
        <h3 className={styles.subTitle}>
          로그인 상태 + activeMenu="results" {logoutMessage && `— ${logoutMessage}`}
        </h3>
      </PageContainer>
      <Header
        isLoggedIn
        activeMenu="results"
        onLogout={() => setLogoutMessage("로그아웃 클릭됨")}
      />
    </section>

    <section className={styles.footerSection}>
      <PageContainer as="div">
        <h2 className={styles.sectionTitle}>Footer</h2>
      </PageContainer>
      <Footer />
    </section>

    <section className={styles.section}>
      <PageContainer as="div">
        <h2 className={styles.sectionTitle}>MobileTabBar</h2>
        <h3 className={styles.subTitle}>active 없음</h3>
        <div className={styles.tabBarDemo}>
          <MobileTabBar />
        </div>
        <h3 className={styles.subTitle}>active="find"</h3>
        <div className={styles.tabBarDemo}>
          <MobileTabBar active="find" />
        </div>
      </PageContainer>
    </section>
    </>
  );
}
