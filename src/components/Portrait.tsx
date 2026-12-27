import Image from "next/image";
import { useId } from "react";

// Each viewport and clipping path is in source pixel coordinates. These are
// specific to the founding roster. Future uploaded headshots use object-fit.
type Frame = {
  x: number;
  y: number;
  width: number;
  source?: [number, number];
  outline: string;
};
const frames: Record<string, Frame> = {
  "/team/vedant.jpg": {
    x: 294,
    y: 192,
    width: 520,
    outline: `M247 894 L258 686 Q294 622 335 607 Q356 593 408 578 Q419 567 443 565 L465 554 Q474 545 493 545 Q492 525 478 497 L471 473 Q464 474 463 457 Q450 428 456 418 L453 409 L454 399 Q440 338 471 302 Q501 269 549 266 Q590 265 615 297 Q637 309 650 336 Q656 348 651 368 L649 390 L650 399 Q661 390 664 404 Q667 417 659 436 Q655 446 661 459 Q665 473 648 468 Q645 496 634 529 L633 554 Q657 560 676 581 Q711 593 728 607 Q815 635 850 770 L854 894 Z`,
  },
  "/team/harshraj.jpg": {
    x: 214,
    y: 204,
    width: 442,
    outline: `M230 788 L231 695 Q240 680 246 657 Q264 611 348 568 L356 558 L372 552 Q377 543 386 542 L372 490 L354 463 Q332 463 336 419 L334 411 L325 399 Q300 376 318 330 L325 315 L344 295 Q357 268 398 265 Q426 263 442 274 Q483 270 500 313 L509 346 L502 387 Q516 410 509 433 Q508 440 498 439 L494 469 L504 516 L516 520 L553 524 Q580 518 591 528 L639 549 Q686 553 738 603 L746 788 Z`,
  },
  "/team/om.jpg": {
    x: -5,
    y: 240,
    width: 652,
    outline: `M45 1059 Q62 941 116 862 L151 836 Q167 794 254 720 Q241 707 228 674 Q209 680 205 641 L204 633 Q173 597 169 576 L145 557 L124 528 Q104 511 114 484 L109 494 Q107 476 119 469 L139 451 L157 444 L158 422 L180 378 L216 356 L204 369 Q238 330 272 335 L294 339 L287 334 Q306 331 323 336 L364 347 L385 355 Q431 356 444 383 Q475 394 475 425 L485 441 L487 475 L485 501 L490 541 L489 563 L476 598 L474 631 Q472 639 463 639 Q461 669 452 682 Q479 678 513 749 Q554 768 567 781 Q673 809 735 847 L745 1059 Z`,
  },
  "/team/madhav.webp": {
    x: 220,
    y: 484,
    width: 760,
    source: [1200, 1600],
    outline: `M135 1480 L168 1358 Q209 1210 265 1161 L397 1091 Q399 1080 429 1070 Q446 1047 477 1044 Q477 1028 505 1015 L505 966 Q499 941 482 904 Q442 938 424 848 Q419 806 445 817 L438 791 Q426 717 449 672 Q476 632 526 606 Q570 573 659 594 L677 601 L696 610 Q758 647 773 694 Q773 721 767 763 L760 808 Q782 799 776 850 Q773 916 739 901 L713 974 L710 1017 Q760 1028 771 1057 L789 1067 L792 1072 Q823 1072 838 1091 L933 1128 Q987 1162 1025 1253 L1110 1480 Z`,
  },
  "/team/shane.jpg": {
    x: 381,
    y: 209,
    width: 388,
    outline: `M373 725 Q375 689 386 608 L389 595 L399 582 Q405 561 424 544 L444 534 L495 515 Q518 495 523 481 L527 460 Q509 435 511 399 Q502 398 505 372 L507 360 Q498 321 530 288 Q551 267 583 265 Q616 263 628 282 L651 306 Q670 328 652 372 L645 379 Q642 441 618 466 L618 480 L624 483 Q642 516 651 514 L667 520 Q677 532 696 537 Q726 557 735 581 L746 610 Q752 646 751 725 Z`,
  },
  "/team/atharva.jpg": {
    x: 292,
    y: 194,
    width: 512,
    outline: `M294 1019 L298 883 Q328 794 357 745 L381 698 L405 667 L435 651 Q447 637 470 630 L493 583 L510 558 L510 550 Q484 554 477 531 L459 483 Q453 464 458 421 L456 396 L461 375 Q441 348 458 325 Q480 283 531 272 Q557 262 587 267 Q626 274 647 302 Q667 322 664 352 L654 422 Q665 455 619 485 Q612 502 617 526 L637 545 L666 594 L698 610 Q738 620 771 648 Q790 663 785 752 L774 814 L782 840 L771 1019 Z`,
  },
  "/team/jalay.jpg": {
    x: 317,
    y: 213,
    width: 368,
    outline: `M322 807 L321 718 L352 576 Q368 525 405 514 L434 505 L469 489 L470 482 L463 456 Q445 443 442 426 Q433 430 432 413 Q419 405 425 384 L428 383 L419 347 Q423 291 474 268 Q511 263 539 278 Q559 288 561 309 Q580 331 570 373 Q584 369 577 397 L570 416 L560 419 Q560 436 550 449 L554 468 Q566 478 579 478 L591 479 L603 486 L647 494 L681 510 Q705 533 717 615 L747 783 L753 807 Z`,
  },
};

export default function Portrait({
  src,
  alt,
  small = false,
}: {
  src: string;
  alt: string;
  small?: boolean;
}) {
  const id = useId();
  const frame = frames[src];
  const [width, height] = frame?.source ?? [1080, 1350];
  const size = frame?.width ?? width;
  const crop = small ? size * 0.77 : size;
  const left = (frame?.x ?? 0) + (size - crop) / 2;
  const top = (frame?.y ?? 0) + (small ? size * 0.047 : 0);
  return (
    <span className={small ? "headshot" : "member-portrait"}>
      {frame && (
        <svg
          className="absolute"
          width="0"
          height="0"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <clipPath id={id} clipPathUnits="objectBoundingBox">
              <path
                transform={`scale(${1 / width} ${1 / height})`}
                d={frame.outline}
              />
            </clipPath>
          </defs>
        </svg>
      )}
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        unoptimized={!!frame}
        sizes={small ? "54px" : "(max-width: 640px) 92vw, 600px"}
        style={
          frame
            ? {
                position: "absolute",
                maxWidth: "none",
                width: (100 * width) / crop + "%",
                height: "auto",
                left: (-100 * left) / crop + "%",
                top: (-100 * top) / (small ? crop : crop * 1.25) + "%",
                clipPath: "url(#" + id + ")",
              }
            : undefined
        }
      />
    </span>
  );
}
