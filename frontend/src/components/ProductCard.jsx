import { Link, useLocation } from 'react-router-dom';
import { assetUrl } from '../services/api';
import { coverOf, hoverOf } from '../utils/productPhotos';
import { productPath } from '../pages/ProductPage';

function fmtPrice(n) {
  return '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2 });
}

// Card titles drop the brand suffix (" / Peacock Genuine Leather") so names
// fit on one or two lines; the product page still shows the full name.
export function shortName(name = '') {
  return name.replace(/\s*\/\s*Peacock Genuine Leather\s*$/i, '').trim() || name;
}

// "−50%" when the product has a higher old price, else null.
function discount(product) {
  const price = Number(product.price), was = Number(product.was_price);
  if (!(price > 0 && was > price)) return null;
  return Math.round((1 - price / was) * 100);
}

export default function ProductCard({ product }) {
  const cover = coverOf(product);
  const off   = discount(product);
  // The photo the admin picked for hover (or the second photo) fades in on hover.
  const hover = hoverOf(product);
  // Tell the product page which Men / Women menu we came from (for its breadcrumb).
  const gender = useLocation().pathname.match(/^\/(men|women)(\/|$)/)?.[1];
  return (
    <Link className="card" to={productPath(product)} state={gender ? { gender } : undefined}>
      <div className="card-img">
        {cover
          ? <>
              <img src={assetUrl(cover)} alt={product.name} loading="lazy" />
              {hover && <img className="card-img-alt" src={assetUrl(hover)} alt="" loading="lazy" />}
            </>
          : <div className="glyph">{product.glyph}</div>
        }
        {off && <div className="sale-badge">−{off}%</div>}
        {product.tag && <div className="tag">{product.tag}</div>}
      </div>
      <div className="card-body">
        <div className="card-name" title={product.name}>{shortName(product.name)}</div>
        {Number(product.price) > 0 && (
          <div className="price">
            {product.was_price && <s>{fmtPrice(product.was_price)}</s>}
            {fmtPrice(product.price)}
          </div>
        )}
      </div>
    </Link>
  );
}
