"use client"

import { useState } from "react"
import Image, { type ImageProps } from "next/image"
import { ImageIcon } from "lucide-react"

type Props = Omit<ImageProps, "src" | "alt"> & {
  src: string
  alt: string
}

export default function ImagemComFallback({ src, alt, className, ...resto }: Props) {
  const [erro, setErro] = useState(false)

  if (erro) {
    const modoFill = resto.fill === true
    return (
      <div
        className={[
          "bg-[#D4C5C0] flex items-center justify-center",
          modoFill ? "absolute inset-0" : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={
          !modoFill
            ? { width: resto.width, height: resto.height }
            : undefined
        }
        aria-label={alt}
        role="img"
      >
        <ImageIcon size={24} className="text-[#1E2A3A]/30" />
      </div>
    )
  }

  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      onError={() => setErro(true)}
      {...resto}
    />
  )
}
