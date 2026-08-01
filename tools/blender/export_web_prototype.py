import bpy
import json
import os
from pathlib import Path
from mathutils.geometry import interpolate_bezier


OUTPUT_DIR = Path(os.environ.get("CAR_WEB_EXPORT_DIR", r"D:\CAR\web-prototype"))
OUTPUT_GLB = OUTPUT_DIR / "car-prototype.glb"
OUTPUT_PATHS = OUTPUT_DIR / "neon-paths.json"


def simple_principled(material, color, metallic, roughness, coat=0.0):
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in shader.inputs:
        shader.inputs["Coat Weight"].default_value = coat
    material.node_tree.links.new(shader.outputs["BSDF"], output.inputs["Surface"])


def sample_bezier(obj, samples_per_segment=14):
    spline = obj.data.splines[0]
    points = spline.bezier_points
    sampled = []
    for index in range(len(points) - 1):
        start = points[index]
        end = points[index + 1]
        segment = interpolate_bezier(
            obj.matrix_world @ start.co,
            obj.matrix_world @ start.handle_right,
            obj.matrix_world @ end.handle_left,
            obj.matrix_world @ end.co,
            samples_per_segment + 1,
        )
        if index:
            segment = segment[1:]
        sampled.extend(segment)
    return sampled


def gltf_point(point):
    # Blender is Z-up; glTF/Three.js is Y-up.
    return [round(point.x, 5), round(point.z, 5), round(-point.y, 5)]


OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# The WebGL reveal shader will own the animation. Export a clean static PBR base.
material_settings = {
    "AF_Liquid_Titanium": ((0.035, 0.04, 0.048, 1.0), 0.58, 0.25, 0.55),
    "AF_Smoked_Titanium": ((0.018, 0.021, 0.025, 1.0), 0.90, 0.16, 0.45),
    "AF_Rim_Titanium": ((0.035, 0.038, 0.043, 1.0), 0.94, 0.14, 0.35),
    "AF_Carbon_Black": ((0.012, 0.014, 0.017, 1.0), 0.25, 0.23, 0.35),
}
for name, settings in material_settings.items():
    material = bpy.data.materials.get(name)
    if material:
        simple_principled(material, *settings)

# The hero stays mostly in shadow, so dozens of interior texture sets would only
# waste bandwidth. Collapse them to the small authored PBR palette for the web copy.
palette = {
    "body": bpy.data.materials.get("AF_Liquid_Titanium"),
    "trim": bpy.data.materials.get("AF_Smoked_Titanium"),
    "rim": bpy.data.materials.get("AF_Rim_Titanium"),
    "tire": bpy.data.materials.get("AF_Tire_Rubber"),
    "carbon": bpy.data.materials.get("AF_Carbon_Black"),
    "glass": bpy.data.materials.get("AF_Smoked_Glass"),
    "headlight": bpy.data.materials.get("AF_Headlight"),
}

for obj in bpy.data.objects:
    if obj.type != "MESH" or obj.name == "AF_Studio_Floor":
        continue
    name = obj.name.lower()
    if "tyre" in name:
        material = palette["tire"]
    elif "rim" in name:
        material = palette["rim"]
    elif any(token in name for token in ("glass", "window", "windscreen")):
        material = palette["glass"]
    elif any(token in name for token in ("lowbeam", "highbeam", "running_light")):
        material = palette["headlight"]
    elif any(token in name for token in ("ext_body", "paint", "bonnet", "bumper_front")):
        material = palette["body"]
    elif any(token in name for token in ("trim", "metal", "chrome")):
        material = palette["trim"]
    else:
        material = palette["carbon"]
    if material:
        obj.data.materials.clear()
        obj.data.materials.append(material)

bpy.ops.outliner.orphans_purge(do_recursive=True)

# Collapse 137 source objects into a handful of material batches. The geometry
# remains identical, while WebGL draw calls drop enough to afford reveal layers.
web_meshes = []
for key, material in palette.items():
    if not material:
        continue
    members = [
        obj for obj in bpy.data.objects
        if obj.type == "MESH"
        and obj.name != "AF_Studio_Floor"
        and len(obj.data.materials)
        and obj.data.materials[0] == material
    ]
    if not members:
        continue
    bpy.ops.object.select_all(action="DESELECT")
    for obj in members:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = members[0]
    bpy.ops.object.join()
    joined = bpy.context.object
    joined.name = f"AF_Web_{key}"
    joined.data.name = f"AF_Web_{key}_Mesh"
    joined.data.materials.clear()
    joined.data.materials.append(material)
    web_meshes.append(joined)

for obj in bpy.context.selected_objects:
    obj.select_set(False)

exported_meshes = []
for obj in web_meshes:
    obj.select_set(True)
    exported_meshes.append(obj)

bpy.context.view_layer.objects.active = exported_meshes[0]
export_args = {
    "filepath": str(OUTPUT_GLB),
    "export_format": "GLB",
    "use_selection": True,
    "export_apply": True,
    "export_yup": True,
    "export_cameras": False,
    "export_lights": False,
    "export_animations": False,
    "export_materials": "EXPORT",
}
try:
    bpy.ops.export_scene.gltf(
        **export_args,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
except Exception:
    bpy.ops.export_scene.gltf(**export_args)

path_order = [
    "headlight_left",
    "hood_left",
    "hood_right",
    "front_rim",
    "front_arch",
    "roof_visible",
    "shoulder_visible",
    "lower_visible",
    "rear_arch",
]
paths = []
for index, key in enumerate(path_order):
    obj = bpy.data.objects.get(f"AF_Path_{key}_Core")
    if not obj:
        continue
    start = round(0.04 + index * 0.065, 4)
    paths.append({
        "id": key,
        "points": [gltf_point(point) for point in sample_bezier(obj)],
        "scroll": {
            "headStart": start,
            "headEnd": round(start + 0.22, 4),
            "tailStart": round(start + 0.085, 4),
            "tailEnd": round(start + 0.31, 4),
        },
    })

payload = {
    "version": 1,
    "coordinateSystem": "gltf-y-up",
    "colors": {"core": "#ff8a72", "halo": "#8f0505"},
    "lineWidth": {"core": 0.0017, "halo": 0.0055},
    "reveal": {
        "axis": "z",
        "front": 2.75,
        "rear": -2.65,
        "feather": 0.48,
        "scrollStart": 0.04,
        "scrollEnd": 0.93,
    },
    "paths": paths,
}
OUTPUT_PATHS.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

print("WEB_EXPORT=" + json.dumps({
    "meshes": len(exported_meshes),
    "paths": len(paths),
    "glb": str(OUTPUT_GLB),
    "paths_json": str(OUTPUT_PATHS),
    "glb_bytes": OUTPUT_GLB.stat().st_size,
}, ensure_ascii=False))
