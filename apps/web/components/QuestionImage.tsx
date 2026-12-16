import Image from "next/image";

export default function QuestionImage({ src }: { src: string }) {
  return (
    <div className="flex justify-center mb-4">
      <Image
        src={src}
        alt="Immagine della domanda"
        width={500}
        height={300}
        className="rounded-lg"
      />
    </div>
  );
}
