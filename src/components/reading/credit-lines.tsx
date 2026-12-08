import { creditText } from "@/services/reading/credit";

export function CreditLines({ originAuthor, penName }: { originAuthor: string; penName: string }) {
  const credit = creditText(originAuthor, penName);
  if (!originAuthor.trim()) {
    return (
      <div className="novel-credit">
        <span>{penName}</span>
      </div>
    );
  }
  return (
    <div className="novel-credit">
      <span>{credit.writtenBy}</span>
      <span>{credit.publishedBy}</span>
    </div>
  );
}
