export default function SectionHeading({ title, description, as: Heading = 'h2' }) {
  return (
    <header className='df-section-heading'>
      <Heading>{title}</Heading>
      {description && <p>{description}</p>}
    </header>
  );
}
