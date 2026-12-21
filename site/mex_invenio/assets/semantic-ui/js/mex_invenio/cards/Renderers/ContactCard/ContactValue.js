import { useTranslation } from "react-i18next";

import { DisplayValue } from "../../CardComponents";
import { CopyEmailButton } from "./CopyEmailButton";
import { CC_EMAIL } from "./constants";

export const ContactValue = ({ v, language }) => {
  const { t } = useTranslation();

  const email = Array.isArray(v.email)
    ? v.email[0]
    : v.email;

  if (!email) {
    return <DisplayValue v={v} language={language} />;
  }

  return (
    <span className="email-container">
      <DisplayValue v={v} language={language} />

      <a
        href={`mailto:${email}?cc=${CC_EMAIL}`}
        className="send-email"
        title={t("sendEmail")}
      >
        <img
          className="ui image icon"
          src="/static/icons/mailto.svg"
          alt={t("sendEmail")}
        />
      </a>

      <CopyEmailButton email={email} />
    </span>
  );
};
