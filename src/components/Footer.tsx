export default function Footer() {
  return (
    <footer className="app-footer">
      <p>© {new Date().getFullYear()} Expenly. All rights reserved.</p>
      <p>
        Contact &amp; support:{' '}
        <a href="https://github.com/rhutik-dev" target="_blank" rel="noopener noreferrer">
          Rhutik Chaudhari
        </a>
      </p>
    </footer>
  );
}
