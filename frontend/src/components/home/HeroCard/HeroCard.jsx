import { useState } from "react";
import Button from "../../ui/Button";
import ChipSelect from "../../ui/ChipSelect";
import TextField from "../../ui/TextField";
import { HOME } from "../../../utils/labels.js";
import styles from "./HeroCard.module.css";

const QUICK_OPTIONS = HOME.hero.quickPhrases.map((phrase) => ({
  value: phrase,
  label: phrase,
}));

// policyCount: 전체 정책 수. 모르면(불러오는 중, 오류) 비워 두면 숫자 없이 보임
export default function HeroCard({ policyCount, onSubmit }) {
  const [text, setText] = useState("");

  // 문구가 입력칸에 들어 있으면 선택된 칩으로 보임
  const selectedPhrases = HOME.hero.quickPhrases.filter((phrase) =>
    text.includes(phrase),
  );

  // 칩을 누르면 문구를 입력칸 끝에 붙이고, 선택된 칩을 다시 누르면 그 문구를 지움
  const handleChipChange = (next) => {
    const added = next.filter((phrase) => !selectedPhrases.includes(phrase));
    const removed = selectedPhrases.filter((phrase) => !next.includes(phrase));

    let result = text;
    removed.forEach((phrase) => {
      result = result.split(phrase).join(" ");
    });
    result = result.replace(/\s{2,}/g, " ").trim();
    added.forEach((phrase) => {
      result = result ? `${result} ${phrase}` : phrase;
    });
    // AI 상담은 500자까지 받는다 (입력칸의 maxLength는 칩으로 붙인 문구까지는 막지 못한다)
    setText(result.slice(0, 500));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit?.(text.trim());
  };

  return (
    <form className={styles.card} onSubmit={handleSubmit}>
      <p className={styles.eyebrow}>{HOME.hero.eyebrow(policyCount)}</p>
      <h1 className={styles.title}>
        {HOME.hero.titleLines.map((line) => (
          <span key={line} className={styles.titleLine}>
            {line}
          </span>
        ))}
      </h1>

      <TextField
        label={HOME.hero.inputLabel}
        hideLabel
        multiline
        placeholder={HOME.hero.inputPlaceholder}
        value={text}
        maxLength={500}
        onChange={(event) => setText(event.target.value)}
      />

      <div className={styles.actions}>
        <ChipSelect
          multiple
          options={QUICK_OPTIONS}
          value={selectedPhrases}
          onChange={handleChipChange}
        />
        <Button type="submit" size="lg" className={styles.submit}>
          {HOME.hero.submit}
        </Button>
      </div>
    </form>
  );
}
