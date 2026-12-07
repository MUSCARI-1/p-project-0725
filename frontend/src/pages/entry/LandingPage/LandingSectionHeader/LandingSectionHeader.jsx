import styles from "./LandingSectionHeader.module.css";

// 영역 위쪽의 작은 제목 + 큰 제목 (가운데 정렬)
// titleLines: 줄바꿈 위치가 정해진 큰 제목. 모바일에서는 이어서 흐른다.
// titleRef: 큰 제목(h2)을 가리키는 ref. "이동 후 포커스"를 줄 때 쓴다.
export default function LandingSectionHeader({ eyebrow, titleLines, titleRef }) {
  return (
    <header className={styles.header}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2 ref={titleRef} tabIndex={-1} className={styles.title}>
        {titleLines.map((line) => (
          <span key={line} className={styles.line}>
            {line}{" "}
          </span>
        ))}
      </h2>
    </header>
  );
}
