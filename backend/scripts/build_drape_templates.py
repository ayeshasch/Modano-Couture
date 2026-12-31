"""Draw the grey templates for South Asian pieces: saree, lehenga, shalwar kameez, sherwani, abaya.

Original artwork, drawn by this script. ``*_accent.png`` marks borders that take the second colour.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / "app" / "assets" / "garments"
W, H, K = 720, 900, 2
Point = tuple[float, float]


def _scale(points: list[Point]) -> list[Point]:
    return [(x * K, y * K) for x, y in points]


def curve(*points: Point, steps: int = 24) -> list[Point]:
    """A smooth line through the points."""
    pts = [points[0], *points, points[-1]]
    out: list[Point] = []
    for a, b, c, d in zip(pts, pts[1:], pts[2:], pts[3:], strict=False):
        for i in range(steps):
            t = i / steps
            out.append(tuple(  # type: ignore[arg-type]
                0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t**2
                       + (3 * q - p - 3 * r + s) * t**3)
                for p, q, r, s in zip(a, b, c, d, strict=True)
            ))
    return [*out, points[-1]]


def mirror(points: list[Point]) -> list[Point]:
    return [(W - x, y) for x, y in reversed(points)]


class Drawing:
    def __init__(self) -> None:
        self.image = Image.new("RGBA", (W * K, H * K))
        self.accent = Image.new("L", self.image.size)

    def _mask(self, outline: list[Point]) -> Image.Image:
        mask = Image.new("L", self.image.size)
        ImageDraw.Draw(mask).polygon(_scale(outline), fill=255)
        return mask

    def piece(self, outline: list[Point], folds: list[list[Point]], light: int = 246) -> None:
        """One piece of cloth: darker toward its edges, with soft folds."""
        mask = self._mask(outline)
        inner = mask.filter(ImageFilter.GaussianBlur(26 * K))
        shade = inner.point(lambda v: int(light - 62 + 62 * min(1, max(0, (v - 110) / 120))))
        lines = Image.new("L", mask.size, 255)
        draw = ImageDraw.Draw(lines)
        for fold in folds:
            draw.line(_scale(fold), fill=150, width=9 * K, joint="curve")
        shade = ImageChops.multiply(shade, lines.filter(ImageFilter.GaussianBlur(6 * K)))
        thin = ImageDraw.Draw(shade)
        thin.line(_scale([*outline, outline[0]]), fill=95, width=2 * K, joint="curve")
        self.image.paste(Image.merge("RGB", [shade] * 3), mask=mask)
        self.accent.paste(0, mask=mask)

    def line(self, points: list[Point], width: int = 2) -> None:
        ImageDraw.Draw(self.image).line(
            _scale(points), fill=(105, 105, 105, 255), width=width * K, joint="curve"
        )

    def band(self, points: list[Point], width: int, inside: list[Point]) -> None:
        mask = Image.new("L", self.image.size)
        ImageDraw.Draw(mask).line(_scale(points), fill=255, width=width * K, joint="curve")
        mask = ImageChops.multiply(mask, self._mask(inside))
        grey = Image.new("RGB", mask.size, "#D2D2D2")
        dark = ImageChops.multiply(self.image.convert("RGB"), grey)
        self.image.paste(dark, mask=mask)
        self.accent = ImageChops.lighter(self.accent, mask)

    def dots(self, points: list[Point], radius: float = 5) -> None:
        draw = ImageDraw.Draw(self.image)
        for x, y in points:
            draw.ellipse(
                [(x - radius) * K, (y - radius) * K, (x + radius) * K, (y + radius) * K],
                fill=(235, 235, 235, 255), outline=(95, 95, 95, 255), width=K,
            )

    def save(self, name: str) -> None:
        self.image.resize((W, H), Image.Resampling.LANCZOS).save(OUT / f"{name}.png", optimize=True)
        self.accent.resize((W, H), Image.Resampling.LANCZOS).save(
            OUT / f"{name}_accent.png", optimize=True
        )


def fan(top: float, bottom: float, spread_top: float, spread_bottom: float, count: int,
        centre: float = W / 2) -> list[list[Point]]:
    """Pleats that open toward the hem."""
    folds = []
    for i in range(count):
        t = -1 + 2 * (i + 0.5) / count
        folds.append([(centre + t * spread_top, top), (centre + t * spread_bottom, bottom)])
    return folds


def sleeve(shoulder: Point, cuff_out: Point, cuff_in: Point, under: Point) -> list[Point]:
    return [shoulder, *curve(shoulder, ((shoulder[0] + cuff_out[0]) / 2 - 12,
            (shoulder[1] + cuff_out[1]) / 2 - 6), cuff_out), cuff_in, under]


def saree() -> None:
    d = Drawing()
    for side in (0, 1):
        arm = sleeve((262, 118), (206, 236), (262, 252), (284, 214))
        d.piece(mirror(arm) if side else arm, [])
    blouse = [*curve((262, 116), (300, 104), (322, 100)),
              *curve((322, 100), (360, 164), (398, 100)),
              *curve((398, 100), (420, 104), (458, 116)), (446, 290), (274, 290)]
    d.piece(blouse, [])
    skirt = [(268, 330), (452, 330), *curve((452, 330), (490, 440), (506, 640), (540, 838)),
             *curve((540, 838), (360, 862), (190, 838)),
             *curve((190, 838), (218, 640), (232, 440), (268, 330))]
    sides = [[(470, 430), (506, 820)], [(248, 430), (214, 820)]]
    d.piece(skirt, [*fan(372, 846, 44, 92, 7, 338), *sides])
    d.band(curve((190, 830), (360, 854), (540, 830)), 34, skirt)
    # The loose end: from the right hip, across the body, over the shoulder and down the back.
    tail = [*curve((414, 106), (470, 118), (506, 220), (538, 420), (560, 640)), (470, 652),
            *curve((470, 652), (462, 430), (446, 260), (404, 150))]
    d.piece(tail, [[(454, 160), (496, 400), (514, 630)], [(436, 170), (474, 400), (490, 636)]])
    d.band([(560, 624), (470, 636)], 44, tail)
    drape = [*curve((398, 100), (446, 102), (464, 124)),
             *curve((464, 124), (438, 236), (380, 330), (282, 408)),
             *curve((282, 408), (258, 384), (256, 330)),
             *curve((256, 330), (312, 262), (360, 190), (398, 100))]
    folds = [[(424, 116), (372, 250), (272, 360)], [(444, 122), (404, 256), (282, 386)]]
    d.piece(drape, folds, 250)
    d.band(curve((464, 124), (438, 236), (380, 330), (282, 408)), 26, drape)
    d.save("saree")


def lehenga() -> None:
    d = Drawing()
    for side in (0, 1):
        arm = sleeve((268, 116), (208, 250), (264, 268), (290, 214))
        d.piece(mirror(arm) if side else arm, [])
        d.band(mirror([(208, 246), (264, 264)]) if side else [(208, 246), (264, 264)], 22,
               mirror(arm) if side else arm)
    top = [*curve((268, 114), (300, 102), (318, 98)), *curve((318, 98), (360, 172), (402, 98)),
           *curve((402, 98), (420, 102), (452, 114)), (438, 316), (282, 316)]
    d.piece(top, [])
    d.band([(282, 308), (438, 308)], 24, top)
    skirt = [(284, 346), (436, 346), *curve((436, 346), (506, 520), (610, 806)),
             *curve((610, 806), (360, 856), (110, 806)), *curve((110, 806), (214, 520), (284, 346))]
    d.piece(skirt, fan(380, 836, 66, 226, 11))
    d.band([(284, 356), (436, 356)], 26, skirt)
    d.band(curve((110, 790), (360, 840), (610, 790)), 46, skirt)
    d.save("lehenga")


def long_top(d: Drawing, hem: float, flare: float, cuff: float) -> list[Point]:
    for side in (0, 1):
        arm = sleeve((262, 112), (176, cuff), (232, cuff + 16), (278, 250))
        d.piece(mirror(arm) if side else arm, [[(246, 200), (212, cuff - 20)]] if not side
                else [[(474, 200), (508, cuff - 20)]])
        edge = [(176, cuff - 6), (232, cuff + 10)]
        d.band(mirror(edge) if side else edge, 20, mirror(arm) if side else arm)
    left = curve((262, 112), (276, 250), (272, 330), (360 - flare, hem))
    body = [*curve((262, 112), (300, 98), (326, 94)), *curve((326, 94), (360, 118), (394, 94)),
            *curve((394, 94), (420, 98), (458, 112)), *[(W - x, y) for x, y in left],
            *curve((360 + flare, hem), (360, hem + 14), (360 - flare, hem)), *reversed(left)]
    d.piece(body, fan(420, hem, 60, flare - 26, 4))
    return body


def kameez() -> None:
    d = Drawing()
    for side in (0, 1):
        leg = [(352, 560), (262, 560), *curve((262, 560), (244, 700), (270, 822)), (340, 822),
               *curve((340, 822), (356, 700), (352, 560))]
        d.piece(mirror(leg) if side else leg,
                [[(W - 304, 640), (W - 300, 810)]] if side else [[(304, 640), (300, 810)]])
        edge = [(270, 812), (340, 812)]
        d.band(mirror(edge) if side else edge, 18, mirror(leg) if side else leg)
    body = long_top(d, 650, 118, 430)
    d.band(curve((242, 640), (360, 654), (478, 640)), 26, body)
    d.line([(360, 114), (360, 250)])
    d.dots([(360, y) for y in (140, 172, 204, 236)], 4)
    d.save("kameez")


def sherwani() -> None:
    d = Drawing()
    body = long_top(d, 740, 112, 440)
    collar = [(322, 98), (332, 74), (388, 74), (398, 98), (360, 116)]
    d.piece(collar, [])
    d.band([(326, 86), (394, 86)], 22, collar)
    d.line([(360, 116), (360, 752)])
    d.band([(360, 116), (360, 430)], 16, body)
    d.dots([(360, y) for y in range(142, 440, 42)], 6)
    d.line([(424, 236), (452, 230)], 3)
    d.save("sherwani")


def abaya() -> None:
    d = Drawing()
    body = long_top(d, 836, 168, 470)
    d.line([(360, 116), (360, 848)])
    d.band([(360, 116), (360, 848)], 20, body)
    d.save("abaya")


if __name__ == "__main__":
    for make in (saree, lehenga, kameez, sherwani, abaya):
        make()
    print("Drew 5 templates.")
