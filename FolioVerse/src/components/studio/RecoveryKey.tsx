import { useState } from "react";
import { Icon } from "../portfolio/Icons";

interface Props {
  value: string;
  slug: string;
  onDone: () => void;
  action?: string;
}

export default function RecoveryKey({ value, slug, onDone, action = "Continue to Studio" }: Props) {
  const [saved, setSaved] = useState(false);
  const [feedback, setFeedback] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback("Recovery key copied.");
    } catch {
      setFeedback("Clipboard unavailable. Select and copy the key or download it.");
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([value + "\n"], { type: "text/plain" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `folioverse-${slug}-recovery-key.txt`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback("Recovery key downloaded.");
  };

  return (
    <div className="fv-key" aria-labelledby="fv-recovery-heading">
      <p className="fv-eyebrow">Owner access</p>
      <h1 id="fv-recovery-heading" tabIndex={-1} ref={(heading) => heading?.focus()}>Save your recovery key.</h1>
      <p>This key can reopen your Studio in another browser. Anyone with the key can manage this portfolio. Store it somewhere private, such as a password manager.</p>
      <label className="fv-field">
        <span>Recovery key</span>
        <input
          className="fv-key-value"
          type="text"
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          readOnly
          spellCheck={false}
          autoComplete="off"
          data-private
        />
      </label>
      <div className="fv-actions">
        <button className="fv-button" type="button" onClick={copy}>Copy key</button>
        <button className="fv-button" type="button" onClick={download}>Download key</button>
      </div>
      <p className="fv-feedback" role="status">{feedback}</p>
      <label className="fv-check fv-key-confirm">
        <input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} />
        <span>I saved this key somewhere private.</span>
      </label>
      <button className="fv-button fv-primary" type="button" disabled={!saved} onClick={onDone}>
        {action} <Icon name="arrow" />
      </button>
    </div>
  );
}
