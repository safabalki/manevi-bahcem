"""Hadis seslendirmesi: VoxCPM2 (huggingface.co/openbmb/VoxCPM2, Apache-2.0, ~5 GB) ile, seçilen sabit erkek sesle.

Kurulum: pip install torch==2.8.0 torchaudio==2.8.0 --index-url https://download.pytorch.org/whl/cpu; pip install voxcpm
Kullanım: python hadis_seslendir.py parcalar.json hedef_klasor [model_klasoru]   (ekran kartsız ~11x süre; ~10 GB bellek)
"""
import json
import sys
from pathlib import Path

import soundfile as sf
import torch
from voxcpm import VoxCPM

KAYNAK = Path(__file__).resolve().parent / "sesler" / "hadis" / "ses-kaynak.mp3"

m = VoxCPM.from_pretrained(sys.argv[3] if len(sys.argv) > 3 else "openbmb/VoxCPM2", load_denoiser=False,
                           optimize=False, device="cpu")
for ad, metin in json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")).items():
    torch.manual_seed(7)
    dalga = m.generate(text=metin, reference_wav_path=str(KAYNAK), cfg_value=2.0, inference_timesteps=10)
    sf.write(str(Path(sys.argv[2]) / f"{ad}.wav"), dalga, m.tts_model.sample_rate)
    print(ad, round(len(dalga) / m.tts_model.sample_rate, 1), "sn", flush=True)
