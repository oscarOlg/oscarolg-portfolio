import type { Locale } from "next-intl";
import type { Testimonial as TestimonialData } from "@/lib/testimonials";
import { Photo } from "./Photo";

/** A couple's quote with their photo. Put one next to every main call to action. */
export function Testimonial({ testimonial, locale, className = "" }: { testimonial: TestimonialData; locale: Locale; className?: string }) {
  return (
    <figure className={`grid grid-cols-[6rem_1fr] items-start gap-5 sm:grid-cols-[10rem_1fr] sm:items-center ${className}`}>
      {testimonial.photo && (
        <Photo photo={testimonial.photo} locale={locale} sizes="(min-width: 640px) 160px, 96px" className="aspect-[4/5] w-full object-cover" />
      )}
      <div className={testimonial.photo ? "" : "col-span-2"}>
        <blockquote className="font-serif text-lg leading-relaxed sm:text-xl">“{testimonial.quote}”</blockquote>
        <figcaption className="mt-3 font-bold">{testimonial.names}</figcaption>
      </div>
    </figure>
  );
}
