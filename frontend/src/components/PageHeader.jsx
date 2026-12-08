// Page banner with a background photo and gradient overlay.
function PageHeader({ eyebrow, title, subtitle, image, children }) {
  return (
    <header className="page-header" style={{ '--header-image': `url(${image})` }}>
      <div className="container page-header__inner">
        <div>
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {children && <div className="page-header__aside">{children}</div>}
      </div>
    </header>
  );
}

export default PageHeader;
