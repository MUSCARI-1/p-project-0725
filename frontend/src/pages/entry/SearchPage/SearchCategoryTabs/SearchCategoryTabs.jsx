import ChipSelect from "../../../../components/ui/ChipSelect";

// options: { value, label }[], value: 선택된 분야, onChange(value)
// TODO: A 담당 Tabs로 교체 (지금은 ChipSelect를 그대로 쓴다)
export default function SearchCategoryTabs({ options, value, onChange }) {
  return <ChipSelect options={options} value={value} onChange={onChange} />;
}
