import { useState, useEffect } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import MarketplaceIcon from '../components/MarketplaceIcon';
import { api, assetUrl } from '../services/api';
import { productPhotos } from '../utils/productPhotos';
import { GENDER_MENUS, genderName } from '../utils/gender';

const GENDER_KEYS = GENDER_MENUS.map(g => g.key);

function fmtPrice(n) {
  return '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2 });
}

// Where a product card links to. Falls back to the id for products without a slug.
export function productPath(p) {
  return `/product/${encodeURIComponent(p.slug || p.id)}`;
}

const MARKETPLACES = [
  { key: 'shopee', label: 'Shopee',      bg: '#ee4d2d' },
  { key: 'tiktok', label: 'TikTok Shop', bg: '#111'    },
  { key: 'lazada', label: 'Lazada',      bg: '#0f146d' },
];

// Styled with Tailwind. Breakpoint max-[991px]: tablets and phones (photo stacks above the details).
const arrowCls =
  'absolute top-1/2 -translate-y-1/2 z-2 size-9 rounded-full border-0 cursor-pointer ' +
  'bg-white/85 hover:bg-white text-ink text-[24px] leading-none shadow-[0_1px_4px_rgba(0,0,0,.15)]';

const buyCls =
  'flex items-center justify-between min-h-12 px-[18px] text-white text-[15px] tracking-[.06em] ' +
  'transition-[filter] duration-150 hover:brightness-110';

const labelCls = 'mb-3 text-[12px] tracking-[.14em] uppercase text-muted';

function parse(v, fallback) {
  if (v && typeof v === 'object') return v;
  try { return JSON.parse(v || fallback); } catch { return JSON.parse(fallback); }
}

export default function ProductPage() {
  const { slug } = useParams();
  const location = useLocation();
  const [product,   setProduct]   = useState(undefined); // undefined = loading, null = not found
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    let alive = true;
    setProduct(undefined);
    setActiveIdx(0);
    window.scrollTo(0, 0);
    // The full product list is usually cached already (we came from a grid);
    // otherwise ask the API for this one product.
    api.getProducts()
      .then(ps => ps.find(p => p.slug === slug || String(p.id) === slug))
      .catch(() => null)
      .then(p => p || api.getProduct(slug))
      .then(p => alive && setProduct(p || null))
      .catch(() => alive && setProduct(null));
    return () => { alive = false; };
  }, [slug]);

  if (product === undefined || product === null) {
    return (
      <>
        <Navbar />
        <section className="section wrap">
          {product === undefined
            ? <div className="loading">Loading product…</div>
            : <div className="empty">
                Product not found. <Link to="/#shop" style={{ textDecoration: 'underline' }}>Browse all products</Link>
              </div>}
        </section>
        <Footer />
      </>
    );
  }

  const colors    = parse(product.colors, '[]');
  const links     = parse(product.links, '{}');
  const images    = productPhotos(product);
  const buyLinks  = MARKETPLACES.filter(m => links[m.key]);

  // Swatches come from the tagged photo colors (one per distinct color) when
  // photos exist, otherwise fall back to the product's plain color list.
  const n         = images.length;
  const hasImages = n > 0;
  const activeImg = hasImages ? images[activeIdx] : null;
  const swatches  = hasImages
    ? [...new Set(images.map(im => im.color).filter(Boolean))]
    : colors;
  const go = (idx) => setActiveIdx((idx + n) % n);

  const specs = [
    ['Brand',      product.brand],
    ['Leather',    product.leather_type],
    ['Hardware',   product.hardware],
    ['Dimensions', product.dimensions],
  ].filter(([, v]) => v);

  const cat = product.category;
  // Breadcrumb follows the Men / Women menus: a men's or women's product uses
  // its own gender; a unisex one uses the menu the shopper came from, if any.
  const gender = GENDER_KEYS.includes(product.gender)
    ? product.gender
    : (GENDER_KEYS.includes(location.state?.gender) ? location.state.gender : null);

  return (
    <>
      <Navbar />

      {/* `!` so these win over the plain .wrap padding in index.css */}
      <section className="wrap pt-8! pb-16! max-[751px]:px-0! max-[751px]:pt-0!">
        <nav className="flex flex-wrap gap-2 mb-5 text-[13px] text-muted max-[751px]:px-5 max-[751px]:pt-4" aria-label="Breadcrumb">
          <Link to="/" className="hover:underline">Home</Link>
          {gender && <><span>/</span><Link to={`/${gender}`} className="hover:underline">{genderName(gender)}</Link></>}
          {cat?.slug && <><span>/</span><Link to={gender ? `/${gender}/${cat.slug}` : `/category/${cat.slug}`} className="hover:underline">{cat.name}</Link></>}
          <span>/</span><span aria-current="page" className="text-ink">{product.name}</span>
        </nav>

        <div className="grid grid-cols-[1fr_1fr] gap-12 items-start max-[991px]:grid-cols-1 max-[991px]:gap-0">
          {/* 2:3, the shape of the uploaded photos, so they fill the frame edge to edge */}
          <div className="relative flex items-center justify-center aspect-[2/3] overflow-hidden bg-white max-[991px]:aspect-square">
            {activeImg
              ? <img className="absolute inset-0 z-1 size-full object-contain" src={assetUrl(activeImg.url)} alt={product.name} />
              : <div className="text-[150px]">{product.glyph}</div>
            }
            {n > 1 && (
              <>
                <button className={`${arrowCls} left-3`} onClick={() => go(activeIdx - 1)} aria-label="Previous photo">‹</button>
                <button className={`${arrowCls} right-3`} onClick={() => go(activeIdx + 1)} aria-label="Next photo">›</button>
                <div className="absolute inset-x-0 bottom-3.5 z-2 flex justify-center gap-2">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      className={`size-2 p-0 rounded-full border border-ink cursor-pointer ${idx === activeIdx ? 'bg-ink' : 'bg-white/70'}`}
                      onClick={() => setActiveIdx(idx)}
                      aria-label={`Go to photo ${idx + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="py-4 max-[991px]:px-0 max-[991px]:pt-8 max-[751px]:px-5">
            <div className="card-cat">{[product.brand, cat?.name].filter(Boolean).join(' · ')}</div>
            <h1 className="mt-1.5 text-[32px] max-[751px]:text-[24px]">{product.name}</h1>

            <div className="flex items-center gap-2 mt-2.5 mb-3.5 text-[13px] text-muted">
              <span className="stars">
                {'★'.repeat(Math.round(product.rating || 0))}{'☆'.repeat(5 - Math.round(product.rating || 0))}
              </span>
              <span>({product.review_count || 0} reviews)</span>
            </div>

            {Number(product.price) > 0 && (
              <div className="mb-[18px] text-[20px] tracking-[.06em] text-ink">
                {product.was_price && <s className="mr-2.5 text-[16px] text-muted">{fmtPrice(product.was_price)}</s>}
                {fmtPrice(product.price)}
              </div>
            )}

            <p className="mb-5 text-[15px]">{product.description}</p>

            {specs.map(([label, value]) => (
              <div key={label} className="flex justify-between py-3 border-t border-line text-[14px]">
                <span className="text-muted">{label}</span><span className="text-ink">{value}</span>
              </div>
            ))}

            {swatches.length > 0 && (
              <div className="flex gap-2.5 mt-4 mb-6">
                {swatches.map((c, i) => (
                  <div
                    key={i}
                    className={`size-[30px] rounded-full cursor-pointer border-2 border-white ${
                      hasImages && activeImg?.color === c ? 'shadow-[0_0_0_1px_var(--ink)]' : 'shadow-[0_0_0_1px_var(--line)]'
                    }`}
                    style={{ background: c }}
                    title={hasImages ? 'View this color' : undefined}
                    onClick={() => hasImages && setActiveIdx(images.findIndex(im => im.color === c))}
                  />
                ))}
              </div>
            )}

            {buyLinks.length > 0 ? (
              <>
                <div className={labelCls}>Buy on</div>
                <div className="flex flex-col gap-2">
                  {buyLinks.map(m => (
                    <a key={m.key} href={links[m.key]} target="_blank" rel="noreferrer" className={buyCls} style={{ background: m.bg }}>
                      <span className="inline-flex items-center gap-2">
                        <MarketplaceIcon brand={m.key} size={18} /> {m.label}
                      </span><span>→</span>
                    </a>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className={labelCls}>Available in branch</div>
                <div className="flex flex-col gap-2">
                  <Link to="/branches" className={`${buyCls} bg-navy`}>
                    <span>Visit our branch</span><span>→</span>
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
