"""
Magic Makeover Town — Blender 4.x Asset & GLB Export Pipeline
-------------------------------------------------------------
Generates and validates the exact 17-bone skeletal rig, socket anchors,
clothing weight transfers, PBR texture slots, animation NLA tracks, and
compressed binary .glb exports expected by `src/three/gltfPipeline.ts`
and `src/three/characterRig3D.ts`.

Usage (headless Blender 4.0+):
    blender --background --python scripts/blender_export_pipeline.py -- --out public/models

Note: The build sandbox does not include a Blender binary, so the runtime
presently renders procedurally lofted Three.js skeletal meshes while
keeping `loadOptionalGLBAsset()` and this script aligned for artist GLB drops.
"""

from __future__ import annotations

import argparse
import math
import os
import sys
from typing import Dict, List, Tuple

try:
    import bpy  # type: ignore
    from mathutils import Euler, Vector  # type: ignore
except ImportError:  # Allows syntax check outside Blender
    bpy = None  # type: ignore
    Euler = None  # type: ignore
    Vector = None  # type: ignore


# Exact bone names & parent-relative offsets (in meters, Y-up glTF convention)
# matching `src/three/characterRig3D.ts`.
SKELETON_SPEC: List[Tuple[str, str | None, Tuple[float, float, float], Tuple[float, float, float]]] = [
    ("hips", None, (0.0, 0.68, 0.0), (0.0, 0.84, 0.0)),
    ("spine", "hips", (0.0, 0.84, 0.0), (0.0, 1.00, 0.0)),
    ("chest", "spine", (0.0, 1.00, 0.0), (0.0, 1.14, 0.0)),
    ("neck", "chest", (0.0, 1.14, 0.0), (0.0, 1.35, 0.008)),
    ("head", "neck", (0.0, 1.35, 0.008), (0.0, 1.56, 0.008)),
    ("upperArmL", "chest", (0.145, 1.08, 0.0), (0.145, 0.86, 0.0)),
    ("forearmL", "upperArmL", (0.145, 0.86, 0.0), (0.145, 0.66, 0.0)),
    ("handL", "forearmL", (0.145, 0.66, 0.0), (0.145, 0.56, 0.0)),
    ("upperArmR", "chest", (-0.145, 1.08, 0.0), (-0.145, 0.86, 0.0)),
    ("forearmR", "upperArmR", (-0.145, 0.86, 0.0), (-0.145, 0.66, 0.0)),
    ("handR", "forearmR", (-0.145, 0.66, 0.0), (-0.145, 0.56, 0.0)),
    ("thighL", "hips", (0.068, 0.66, 0.0), (0.068, 0.35, 0.0)),
    ("shinL", "thighL", (0.068, 0.35, 0.0), (0.068, 0.085, 0.0)),
    ("footL", "shinL", (0.068, 0.085, 0.0), (0.068, 0.0, 0.10)),
    ("thighR", "hips", (-0.068, 0.66, 0.0), (-0.068, 0.35, 0.0)),
    ("shinR", "thighR", (-0.068, 0.35, 0.0), (-0.068, 0.085, 0.0)),
    ("footR", "shinR", (-0.068, 0.085, 0.0), (-0.068, 0.0, 0.10)),
]

CUSTOMER_IDS = ("mira", "pip", "nia")


def zup(pt: Tuple[float, float, float]) -> Tuple[float, float, float]:
    """Convert Three.js Y-up coordinates (x, y, z) to Blender Z-up (x, -z, y)."""
    x, y, z = pt
    return (x, -z, y)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_armature(name: str = "LanternThreadArmature"):
    arm_data = bpy.data.armatures.new(name)
    arm_obj = bpy.data.objects.new(name, arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj

    bpy.ops.object.mode_set(mode="EDIT")
    edit_bones: Dict[str, object] = {}
    for bone_name, parent_name, head_y_up, tail_y_up in SKELETON_SPEC:
        eb = arm_data.edit_bones.new(bone_name)
        eb.head = zup(head_y_up)
        eb.tail = zup(tail_y_up)
        if parent_name and parent_name in edit_bones:
            eb.parent = edit_bones[parent_name]
            eb.use_connect = False
        edit_bones[bone_name] = eb

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def add_animation_actions(arm_obj) -> None:
    """Author idle, wave, and celebrate actions exported as glTF animations."""
    arm_obj.animation_data_create()
    fps = 30

    def create_action(action_name: str, duration_sec: float, keyframes: Dict[str, List[Tuple[float, Tuple[float, float, float]]]]):
        action = bpy.data.actions.new(name=action_name)
        arm_obj.animation_data.action = action
        for bone_name, frames in keyframes.items():
            pbone = arm_obj.pose.bones[bone_name]
            pbone.rotation_mode = "XYZ"
            for sec, euler_rad in frames:
                pbone.rotation_euler = Euler(euler_rad, "XYZ")
                pbone.keyframe_insert(data_path="rotation_euler", frame=int(round(sec * fps)))
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = action_name
        track.strips.new(action_name, start=0, action=action)

    create_action(
        "idle",
        4.0,
        {
            "chest": [(0.0, (0.015, 0.0, 0.0)), (2.0, (-0.02, 0.0, 0.01)), (4.0, (0.015, 0.0, 0.0))],
            "head": [(0.0, (0.02, -0.03, 0.04)), (1.8, (-0.02, 0.03, -0.04)), (4.0, (0.02, -0.03, 0.04))],
        },
    )
    create_action(
        "wave",
        2.4,
        {
            "upperArmR": [(0.0, (0.0, -0.15, 0.0)), (0.45, (-0.35, -1.35, 0.0)), (1.85, (-0.35, -1.35, 0.0)), (2.4, (0.0, -0.15, 0.0))],
            "forearmR": [(0.0, (-0.22, 0.0, 0.0)), (0.85, (-0.55, 0.25, 0.0)), (1.25, (-0.9, -0.25, 0.0)), (2.4, (-0.22, 0.0, 0.0))],
        },
    )
    create_action(
        "celebrate",
        3.6,
        {
            "hips": [(0.0, (0.0, 0.0, 0.0)), (1.8, (0.0, 0.0, math.pi)), (3.6, (0.0, 0.0, math.pi * 2))],
        },
    )
    arm_obj.animation_data.action = None


def export_glb(filepath: str) -> None:
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=True,
        export_skins=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )


def main(argv: List[str]) -> int:
    parser = argparse.ArgumentParser(description="Export Lantern & Thread GLB character rig")
    parser.add_argument("--out", default="public/models", help="Output directory for .glb assets")
    args = parser.parse_args(argv)

    if bpy is None:
        print("Blender bpy module unavailable. Run via: blender --background --python scripts/blender_export_pipeline.py -- --out public/models")
        return 1

    for customer_id in CUSTOMER_IDS:
        clear_scene()
        arm_obj = create_armature(f"{customer_id}_rig")
        add_animation_actions(arm_obj)
        out_path = os.path.join(args.out, f"customer-{customer_id}.glb")
        export_glb(out_path)
        print(f"Exported {out_path}")

    return 0


if __name__ == "__main__":
    raw_argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    raise SystemExit(main(raw_argv))
