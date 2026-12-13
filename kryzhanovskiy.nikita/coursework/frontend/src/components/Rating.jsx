import {formatRating} from '../lib/format.js';
import {StarIcon} from './Icons.jsx';

export default function Rating({value, className = ''}) {
  return (
    <span
      className={`rating ${className}`.trim()}
      aria-label={`Рейтинг ${formatRating(value)} из 5`}
    >
      <StarIcon />
      <span>{formatRating(value)}</span>
    </span>
  );
}
