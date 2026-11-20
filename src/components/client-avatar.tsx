// All pass contrast with white text; none are red or amber, which mean warnings
const COLORS = ["bg-primary", "bg-violet-800", "bg-blue-700", "bg-pink-700", "bg-slate-700"];
const SIZES = { sm: "size-10 text-sm", md: "size-12 text-lg" };

export function ClientAvatar({
  id,
  firstName,
  lastName,
  size = "md",
}: {
  id: string;
  firstName: string;
  lastName: string;
  size?: keyof typeof SIZES;
}) {
  return (
    <span
      aria-hidden="true"
      className={`${COLORS[hash(id) % COLORS.length]} ${SIZES[size]} flex shrink-0 items-center justify-center rounded-full font-heading font-semibold text-white`}
    >
      {firstName[0]}
      {lastName[0]}
    </span>
  );
}

// Same id → same color on every screen and every day
function hash(value: string) {
  let total = 0;
  for (const char of value) total = (total * 31 + char.charCodeAt(0)) >>> 0;
  return total;
}
