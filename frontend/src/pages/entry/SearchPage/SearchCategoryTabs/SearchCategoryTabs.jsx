import ChipSelect from "../../../../components/ui/ChipSelect";

// options: { value, label }[], value: 선택된 분야
// TODO: A 담당 Tabs로 교체 (지금은 ChipSelect를 그대로 써서 모양만 만든다)
export default function SearchCategoryTabs({ options, value }) {
  return <ChipSelect options={options} value={value} />;
}
