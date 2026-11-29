import type { SVGProps } from 'react';
import type { MartCategory } from './martData';

type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps): IconProps => ({
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  ...props,
});

export const BasketIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M4 9h16l-2 11H6L4 9Z" />
    <path d="M8 9 12 3l4 6" />
    <path d="M9.5 13v3M14.5 13v3" />
  </svg>
);

export const VegetablesIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M4 20c0-8 5-14 16-15 0 11-6 16-14 16" />
    <path d="M4 20c4-4 7-6 11-7" />
  </svg>
);

export const GroceriesIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M12 21V8" />
    <path d="M12 12c-2-1-3-3-3-5 2 0 3 2 3 5Z" />
    <path d="M12 12c2-1 3-3 3-5-2 0-3 2-3 5Z" />
    <path d="M12 17c-2-1-3-3-3-5 2 0 3 2 3 5Z" />
    <path d="M12 17c2-1 3-3 3-5-2 0-3 2-3 5Z" />
  </svg>
);

export const DairyIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M9 3h6v3l2 2v13H7V8l2-2V3Z" />
    <path d="M7 12h10" />
  </svg>
);

export const MedicineIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M10.5 3.5a4.95 4.95 0 0 1 7 7l-7 7a4.95 4.95 0 0 1-7-7l7-7Z" />
    <path d="m7 7 10 10" />
  </svg>
);

export const BeveragesIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M6 8h12l-1.5 12h-9L6 8Z" />
    <path d="M8 3h6l-2 5" />
  </svg>
);

export const SnacksIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="9" cy="10" r="0.9" />
    <circle cx="14" cy="9" r="0.9" />
    <circle cx="13" cy="15" r="0.9" />
  </svg>
);

export const PersonalCareIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M10 3h4v2h-4z" />
    <path d="M8 8h8v13H8z" />
    <path d="M10 8V5h4v3" />
    <path d="M8 12h8" />
  </svg>
);

export const HouseholdIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M14 4l6 6" />
    <path d="M9 9l6 6" />
    <path d="M5 20c0-4 2-6 5-7l4 4c-1 3-3 5-7 5H5v-2Z" />
  </svg>
);

export const ScooterIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <circle cx="6" cy="17" r="2.3" />
    <circle cx="18" cy="17" r="2.3" />
    <path d="M8.3 17h7.4l2-9h3" />
    <path d="M13 17 10.5 8H7" />
  </svg>
);

export const StorefrontIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M4 9h16v11H4z" />
    <path d="M3 9l2-5h14l2 5" />
    <path d="M9 20v-6h6v6" />
  </svg>
);

export const VerifiedIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="m12 3 2.2 1.6 2.7-.2.9 2.6 2.2 1.7-1 2.6 1 2.6-2.2 1.7-.9 2.6-2.7-.2L12 21l-2.2-1.6-2.7.2-.9-2.6L4 15.3l1-2.6-1-2.6 2.2-1.7.9-2.6 2.7.2L12 3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export function MartCategoryIcon({
  category,
  ...props
}: { category: MartCategory | 'All' } & IconProps) {
  switch (category) {
    case 'Vegetables & Fruits':
      return <VegetablesIcon {...props} />;
    case 'Groceries':
      return <GroceriesIcon {...props} />;
    case 'Dairy & Bakery':
      return <DairyIcon {...props} />;
    case 'Medicines':
      return <MedicineIcon {...props} />;
    case 'Beverages':
      return <BeveragesIcon {...props} />;
    case 'Snacks':
      return <SnacksIcon {...props} />;
    case 'Personal Care':
      return <PersonalCareIcon {...props} />;
    case 'Household':
      return <HouseholdIcon {...props} />;
    default:
      return <BasketIcon {...props} />;
  }
}
