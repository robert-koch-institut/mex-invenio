import { Trans, useTranslation } from "react-i18next";
import { CopyEmailButton } from "./CopyEmailButton";
import { CC_EMAIL } from "./constants";

export const ContactReminder = () => {
  const { t } = useTranslation();

  const emailTag = (
    <span
      className="tag"
      style={{ display: "inline-flex", gap: ".5rem" }}
    >
      <a
        href={`mailto:${CC_EMAIL}`}
        title={t("sendEmail")}
      >
        {/* Keeping this formatted like this to remain parity with old code but it feels unnecessary */}
        mex [at] rki.de
      </a>

      <CopyEmailButton email={CC_EMAIL} />
    </span>
  );

  return (
    <div className="additional_info tags">
      <p>
        <Trans
          i18nKey="contactCcReminder"
          components={{ email: emailTag }}
        />
      </p>
    </div>
  );
};
