/** A saved reference, and the button that opens WhatsApp when the club has a number. */
export default function WhatsAppStep({ reference, url, purpose, label = "Open WhatsApp", blocked = false }) {
  return (
    <>
      <p>Your reference</p>
      <p className="reserve-reference">{reference}</p>
      {url ? (
        <>
          {blocked && <p role="alert">WhatsApp did not open. Use the button below.</p>}
          <p>Send the message on WhatsApp so the team can {purpose}.</p>
          <a className="btn" href={url} target="_blank" rel="noopener noreferrer">{label}</a>
        </>
      ) : <p>Keep this reference and give it to the club&apos;s team to {purpose}.</p>}
    </>
  );
}
