import { PetSprite } from "@/components/pet/pet-sprite";

/** น้องสองตัวบนพื้นไม้: อีกฝ่ายซ้าย เราขวา · partner null = ยังไม่มีคู่ */
export function FloorPets({ me, partner }: { me: string | null; partner: { character: string | null } | null }) {
  return (
    <div className="flex w-full items-end justify-between">
      {partner && <PetSprite character={partner.character} mood="happy" pose="stand" size={104} />}
      <PetSprite character={me} mood="happy" pose="stand" size={104} flip className="ml-auto" />
    </div>
  );
}
