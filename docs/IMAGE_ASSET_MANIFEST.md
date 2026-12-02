# DentaFinder image asset manifest

Eight original synthetic concepts were generated using ImageGen. WebP exports were cropped, resized and encoded locally with Sharp at quality 79, with metadata omitted. No external stock was imported. Generated scenes, people and interiors are fictional editorial illustrations. Their provenance does not identify a practice, reviewer, dentist or patient.

## Inventory

| Filename | Intended use | Ratio and pixels | WebP bytes | Alternative text if used as content |
| --- | --- | --- | ---: | --- |
| `clinic-hero.webp` | Homepage introduction | 4:3 · 1440 × 1080 | 136,574 | DE: Heller Behandlungsraum mit einem türkisen Behandlungsstuhl. EN: Sunlit treatment room with a teal dental chair. |
| `clinic-hero-720.webp` | Responsive homepage derivative | 4:3 · 720 × 540 | 53,088 | Uses the same alternative text as the hero concept. |
| `dental-reception.webp` | Dentist registration section on the homepage | 4:3 · 960 × 720 | 54,790 | DE: Heller Empfang mit einer Theke aus hellem Holz. EN: Bright dental reception with a light wood desk. |
| `dental-consultation.webp` | About page | 4:3 · 960 × 720 | 63,148 | DE: Eine Zahnärztin erklärt einem Erwachsenen ein Modell des Gebisses. EN: A dentist explains a dental model to an adult. |
| `treatment-room.webp` | Optional editorial illustration for an information page | 3:2 · 1080 × 720 | 81,000 | DE: Unbesetzter Behandlungsraum mit großen Fenstern. EN: Unoccupied treatment room with large windows. |
| `dental-team.webp` | Optional visual for practice onboarding or About | 3:2 · 1080 × 720 | 85,710 | DE: Ein fiktives Praxisteam in einem hellen Raum. EN: A fictional dental team in a bright room. |
| `dental-detail.webp` | Optional decorative crop on an information page | 3:2 · 1080 × 720 | 79,414 | DE: Dentalspiegel neben geriffeltem Glas und Keramik. EN: Dental mirror beside ribbed glass and ceramic. |
| `clinic-corridor.webp` | Desktop authentication panel | 4:5 · 800 × 1000 | 46,426 | DE: Heller Praxisflur mit gebogener Glaswand. EN: Bright clinic corridor with a curved glass partition. |
| `practice-placeholder.webp` | Generic image on practice cards and details | 12:5 · 840 × 350 | 18,694 | DE: Weißes Zahnmodell aus Keramik auf einer türkisen Fläche. EN: White ceramic tooth model on a teal surface. |

The hero, reception, consultation, corridor and placeholder are in `frontend/public/editorial/`. Their current use is decorative, with empty alternative text on HTML images. The editorial panels display “Symbolbild” or “Illustrative image”. The stylized listing placeholder provides no information about the listed practice. The three unused concepts in `frontend/src/assets/images/editorial/` are ready for review without being included in the public build.

## Generation prompts

Shared direction for every concept: original photorealistic healthcare editorial photography with natural daylight, clean whites and warm neutral materials, a restrained teal palette, calm modern atmosphere and realistic detail. Use a fictional generic setting. Exclude lettering, signage, logos, watermarks, recognizable real people, procedures and patient records.

| Concept | Subject and composition |
| --- | --- |
| Hero | Modern premium European dental clinic interior for the public DentaFinder landing page. Landscape 4:3 crop for a tall image panel. Show the chair to the right, with an oak cabinet and a broad sunlit window, eye-level 28 mm composition. |
| Reception | A bright European dental reception with a light oak desk and one subtle teal accent. Landscape editorial image with a balanced crop. |
| Consultation | A fictional dentist explaining a dental model to a fictional adult patient, candid mid shot, both in profile, natural hand anatomy. Landscape editorial framing with room to crop. |
| Treatment room | An unoccupied bright modern European dental treatment room, chair and overhead dental light, wide architectural framing. |
| Team | A fictional small dental care team in a bright, contemporary European clinic, candid relaxed group portrait in neutral and teal scrubs, natural posture and anatomically realistic hands, soft window daylight, white and oak interior with muted teal details. Professional, calm, welcoming, restrained grading, 3:2 framing. Exclude badges. |
| Detail | An abstract close-up of translucent ribbed glass and matte ceramic beside a clean dental mirror, teal reflections. Landscape editorial framing. |
| Authentication | A calm European dental clinic corridor with a curved frosted glass partition and soft teal reflections, portrait 4:5 center composition suitable for a sign-in panel. |
| Placeholder | A neutral editorial still life of a small white ceramic tooth model on a pale teal surface, simple centered visual, without a clinic setting. Compose for a shallow landscape crop. |

Use fixed image dimensions or an explicit aspect ratio in the layout. Request the hero at high priority with responsive sources. Lazy-load below-the-fold editorial images and repeated thumbnails. The decorative authentication image is applied through CSS and hidden at compact widths. Keep generated artwork separate from any future actual practice media.
