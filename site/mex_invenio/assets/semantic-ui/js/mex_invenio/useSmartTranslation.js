import { useCallback } from 'react';
import { useTranslation } from "react-i18next";

export const useSmartTranslation = (context) => {
  const { t } = useTranslation();

  const smartT = useCallback((key) => {
    const key_without_context = key.replace("mex:", "") + ".singular";
    const key_with_context = key.replace("mex:", "") + ".singular_" + context;

    const translated_key_without_context = t(key_without_context);

    if (translated_key_without_context == key_without_context) {
      return t(key_with_context);
    }

    return translated_key_without_context;
  }, [context, t])

  return {
    t,
    smartT
  }
}
