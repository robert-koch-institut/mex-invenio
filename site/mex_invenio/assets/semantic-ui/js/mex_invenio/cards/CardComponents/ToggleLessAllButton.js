import { useTranslation } from "react-i18next";
import { Button } from "semantic-ui-react";

export const ToggleLessAllButton = ({
  expanded,
  onToggle,
  total,
  disabled = false,
  loading = false,
}) => {
  const { t } = useTranslation();

  return (
    <Button
      type="button"
      className="link-like"
      aria-expanded={expanded}
      disabled={disabled}
      loading={loading}
      onClick={onToggle}
    >
      {expanded
        ? `${t("Show less")} ▲`
        : `${t("Show all")} (${total}) ▼`}
    </Button>
  );
};
