"""Pre-generate short spoken MP3 advice files per language with edge-tts."""

from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path
from typing import Any

import edge_tts

from config_loader import AUDIO_OUT_DIR, DATA_OUT_DIR, ROOT_DIR, load_languages

I18N_DIR = ROOT_DIR / "app" / "i18n"


def _load_i18n(lang_code: str) -> dict[str, str]:
    path = I18N_DIR / f"{lang_code}.json"
    with path.open("r", encoding="utf-8") as f:
        raw = json.load(f)
    flat: dict[str, str] = {}
    for k, v in raw.items():
        if isinstance(v, str):
            flat[k] = v
        elif isinstance(v, dict) and "text" in v:
            flat[k] = str(v["text"])
    return flat


def _format_template(template: str, **vars_map: Any) -> str:
    result = template
    for k, v in vars_map.items():
        result = result.replace(f"{{{k}}}", str(v))
    return result


def build_spoken_text(series: dict[str, Any], lang_code: str, strings: dict[str, str]) -> str:
    """Assemble concise, natural farmer-friendly spoken text for a series and language."""
    advice = series["advice"]
    crop_name = series["crop"]["name"].get(lang_code) or series["crop"]["name"]["en"]
    mandi_name = series["mandi"]["name"].get(lang_code) or series["mandi"]["name"]["en"]
    current_price = int(round(float(series["current_price"])))

    action_key = "action_wait" if advice["action"] == "WAIT" else "action_sell_now"
    action_text = strings.get(action_key, advice["action"])

    reason_key = f"reason_{advice['reason_code']}"
    reason_template = strings.get(reason_key, "")
    reason_text = _format_template(
        reason_template,
        days=advice["horizon_days"],
        pct=f"{abs(float(advice['expected_change_pct'])):.1f}",
        peak=int(round(float(advice["peak_price"]))),
    )

    # Spoken opening with crop, mandi, and today's price
    if lang_code == "kn":
        intro = f"{mandi_name} ಮಂಡಿಯಲ್ಲಿ {crop_name} ಇಂದಿನ ಬೆಲೆ {current_price} ರೂಪಾಯಿ."
    elif lang_code == "hi":
        intro = f"{mandi_name} मंडी में {crop_name} का आज का भाव {current_price} रुपये प्रति क्विंटल है।"
    else:
        intro = f"Today's {crop_name} price in {mandi_name} mandi is {current_price} rupees per quintal."

    parts = [intro, f"{action_text}.", reason_text]

    better = advice.get("better_nearby_mandi")
    if better:
        better_name = better["name"].get(lang_code) or better["name"]["en"]
        better_tip = _format_template(
            strings.get("better_mandi_tip", ""),
            mandi=better_name,
            km=better["distance_km"],
            price=int(round(float(better["current_price"]))),
            gain=int(round(float(better["net_gain"]))),
        )
        if better_tip:
            parts.append(better_tip)

    return " ".join(p.strip() for p in parts if p and p.strip())


async def _synthesize_one(
    semaphore: asyncio.Semaphore,
    text: str,
    voice: str,
    out_path: Path,
    retries: int = 3,
) -> bool:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    async with semaphore:
        for attempt in range(retries):
            try:
                comm = edge_tts.Communicate(text=text, voice=voice)
                await comm.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 0:
                    return True
            except Exception as exc:  # noqa: BLE001
                if attempt == retries - 1:
                    print(f"[tts_generate] Failed {out_path.name} ({voice}): {exc}")
                    return False
                await asyncio.sleep(1.0 * (attempt + 1))
    return False


async def generate_all_audio(
    data_dir: Path = DATA_OUT_DIR,
    audio_dir: Path = AUDIO_OUT_DIR,
    only_series: str | None = None,
) -> tuple[int, int]:
    """Generate MP3s for every series and configured language."""
    languages_cfg = load_languages()["languages"]
    i18n_by_lang = {lang["code"]: _load_i18n(lang["code"]) for lang in languages_cfg}

    series_files = sorted((data_dir / "series").glob("*.json"))
    if only_series:
        series_files = [p for p in series_files if p.stem == only_series]

    semaphore = asyncio.Semaphore(4)
    tasks = []

    for sf in series_files:
        with sf.open("r", encoding="utf-8") as f:
            series = json.load(f)
        series_id = series["id"]

        for lang_cfg in languages_cfg:
            code = lang_cfg["code"]
            voice = lang_cfg["tts_voice"]
            spoken = build_spoken_text(series, code, i18n_by_lang[code])
            out_path = audio_dir / code / f"{series_id}.mp3"
            tasks.append(_synthesize_one(semaphore, spoken, voice, out_path))

    results = await asyncio.gather(*tasks)
    succeeded = sum(1 for ok in results if ok)
    total = len(results)
    print(f"Generated {succeeded}/{total} MP3 audio files in {audio_dir}")
    return succeeded, total


def main() -> None:
    parser = argparse.ArgumentParser(description="Pre-generate edge-tts MP3 advice audio.")
    parser.add_argument(
        "--only",
        type=str,
        default=None,
        help="Optional series ID (e.g. ragi_tumkur) to synthesize only one series.",
    )
    args = parser.parse_args()
    asyncio.run(generate_all_audio(only_series=args.only))


if __name__ == "__main__":
    main()
