// Interface messages. Arabic is the language the app was written in; English is the fallback
// for any message a language does not have yet.
import ar from "./messages/ar.json";
import en from "./messages/en.json";
import fr from "./messages/fr.json";
import es from "./messages/es.json";
import de from "./messages/de.json";
import tr from "./messages/tr.json";
import id from "./messages/id.json";
import ur from "./messages/ur.json";
import zh from "./messages/zh.json";
import ja from "./messages/ja.json";
import ko from "./messages/ko.json";
import ru from "./messages/ru.json";
import hi from "./messages/hi.json";
import pt from "./messages/pt.json";
import bn from "./messages/bn.json";
import fa from "./messages/fa.json";
import ms from "./messages/ms.json";
import sw from "./messages/sw.json";
import it from "./messages/it.json";
import nl from "./messages/nl.json";
import pl from "./messages/pl.json";
import uk from "./messages/uk.json";
import ha from "./messages/ha.json";
import ta from "./messages/ta.json";
import te from "./messages/te.json";
import th from "./messages/th.json";
import vi from "./messages/vi.json";
import fil from "./messages/fil.json";
import am from "./messages/am.json";
import so from "./messages/so.json";

type Messages = Record<string, string>;
export type MessageVars = Record<string, string | number>;

const MESSAGES: Record<string, Messages> = {
  ar, en, fr, es, de, tr, id, ur, zh, ja, ko, ru, hi, pt, bn, fa, ms, sw, it, nl, pl, uk, ha, ta, te, th, vi, fil, am, so,
};

// Message for a language. A missing or empty one falls back to English, then to the key itself.
// {name} placeholders are filled from vars.
export function translate(language: string, key: string, vars?: MessageVars): string {
  const text = MESSAGES[language]?.[key] || MESSAGES.en[key] || key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (placeholder, name: string) => (name in vars ? String(vars[name]) : placeholder));
}
