import bpy
import json
import math
import os
import re
from pathlib import Path
from mathutils import Matrix, Vector


OUTPUT_BLEND = Path(os.environ.get("CAR_OUTPUT_BLEND", r"D:\CAR\car-working.blend"))
OUTPUT_RENDER = Path(os.environ.get("CAR_OUTPUT_RENDER", r"D:\CAR\renders\titanium-test.png"))


def strip_index(name):
    return re.sub(r"_\d+$", "", name)


def semantic_name(obj):
    if obj.name == "Cube":
        return "Cube"
    path = []
    parent = obj.parent
    while parent:
        path.append(parent.name)
        parent = parent.parent
    path.reverse()
    if len(path) >= 2:
        return strip_index(path[-2])
    if path:
        return strip_index(path[-1])
    return strip_index(obj.name)


REMOVE_PATTERNS = (
    "badge",
    "logo",
    "plate",
    "engine1",
    "engine2",
    "engine_color",
    "camera_lens",
    "door_camera",
    "rear_camera",
    "fuel",
    "temp_",
    "rpm",
    "gauges",
    "lcd",
    "int_run",
    "int_high",
    "int_blinker",
    "pedals",
    "belts",
    "buckle",
    "speakers",
    "overhead_light",
    "interior_buttons",
    "stitches",
    "stitching",
    "seats_buttons",
    "seats_rails",
    "steering_buttons",
    "running_inside",
    "weirdahhmesh",
    "bonnet_inside",
    "boot_inside",
)


def should_remove(name):
    lowered = name.lower()
    return name == "Cube" or any(pattern in lowered for pattern in REMOVE_PATTERNS)


def make_principled_material(name, base_color, metallic=0.0, roughness=0.4,
                             coat=0.0, coat_roughness=0.1,
                             emission=None, emission_strength=0.0):
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    shader.inputs["Base Color"].default_value = base_color
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in shader.inputs:
        shader.inputs["Coat Weight"].default_value = coat
    if "Coat Roughness" in shader.inputs:
        shader.inputs["Coat Roughness"].default_value = coat_roughness
    if emission and "Emission Color" in shader.inputs:
        shader.inputs["Emission Color"].default_value = emission
        shader.inputs["Emission Strength"].default_value = emission_strength
    material.node_tree.links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    return material


def make_glass_material():
    material = bpy.data.materials.get("AF_Smoked_Glass") or bpy.data.materials.new("AF_Smoked_Glass")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    shader.inputs["Base Color"].default_value = (0.008, 0.012, 0.016, 1.0)
    shader.inputs["Roughness"].default_value = 0.08
    shader.inputs["Metallic"].default_value = 0.0
    shader.inputs["IOR"].default_value = 1.46
    if "Transmission Weight" in shader.inputs:
        shader.inputs["Transmission Weight"].default_value = 0.28
    shader.inputs["Alpha"].default_value = 0.42
    material.surface_render_method = "DITHERED"
    material.node_tree.links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    return material


def assign_single_material(obj, material):
    obj.data.materials.clear()
    obj.data.materials.append(material)


def point_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def add_area(name, location, target, energy, color, size, size_y=None):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    data.shape = "RECTANGLE"
    data.size = size
    data.size_y = size_y if size_y is not None else size
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    point_at(obj, target)
    return obj


def add_spot(name, location, target):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy = 260
    data.color = (0.76, 0.88, 1.0)
    data.spot_size = math.radians(24)
    data.spot_blend = 0.7
    data.shadow_soft_size = 0.12
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    point_at(obj, target)
    return obj


original_meshes = [obj for obj in bpy.data.objects if obj.type == "MESH"]
removed = []
kept = []

for obj in original_meshes:
    semantic = semantic_name(obj)
    if should_remove(semantic):
        removed.append({"name": semantic, "triangles": len(obj.data.loop_triangles)})
        bpy.data.objects.remove(obj, do_unlink=True)
        continue
    world = Matrix.Scale(100.0, 4) @ obj.matrix_world
    obj.parent = None
    obj.matrix_world = world
    obj.name = semantic
    kept.append(obj)

for obj in list(bpy.data.objects):
    if obj.type in {"EMPTY", "CAMERA", "LIGHT"}:
        bpy.data.objects.remove(obj, do_unlink=True)

# Center the car and put the tyres on the ground.
corners = [obj.matrix_world @ Vector(corner) for obj in kept for corner in obj.bound_box]
minimum = Vector((min(v.x for v in corners), min(v.y for v in corners), min(v.z for v in corners)))
maximum = Vector((max(v.x for v in corners), max(v.y for v in corners), max(v.z for v in corners)))
offset = Vector((-(minimum.x + maximum.x) * 0.5, -(minimum.y + maximum.y) * 0.5, -minimum.z))
for obj in kept:
    obj.location += offset

body = make_principled_material(
    "AF_Liquid_Titanium",
    (0.035, 0.04, 0.048, 1.0),
    metallic=0.58,
    roughness=0.25,
    coat=0.55,
    coat_roughness=0.12,
)
trim = make_principled_material(
    "AF_Smoked_Titanium",
    (0.018, 0.021, 0.025, 1.0),
    metallic=0.9,
    roughness=0.16,
    coat=0.45,
    coat_roughness=0.1,
)
rim = make_principled_material(
    "AF_Rim_Titanium",
    (0.035, 0.038, 0.043, 1.0),
    metallic=0.94,
    roughness=0.14,
    coat=0.35,
    coat_roughness=0.08,
)
tire = make_principled_material("AF_Tire_Rubber", (0.008, 0.009, 0.01, 1.0), roughness=0.68)
carbon = make_principled_material("AF_Carbon_Black", (0.012, 0.014, 0.017, 1.0), metallic=0.25, roughness=0.23, coat=0.35)
glass = make_glass_material()
headlight = make_principled_material(
    "AF_Headlight",
    (0.2, 0.28, 0.38, 1.0),
    metallic=0.0,
    roughness=0.12,
    emission=(0.72, 0.88, 1.0, 1.0),
    emission_strength=5.0,
)

for obj in kept:
    name = obj.name.lower()
    material_names = {material.name.lower() for material in obj.data.materials if material}
    if "ext_carpaint" in material_names or any(token in name for token in ("ext_body", "door_l_paint", "door_r_paint", "bumper_front", "bonnet")):
        assign_single_material(obj, body)
    elif any(token in name for token in ("rim_gold", "rim_metal", "rim_pp_chrome")):
        assign_single_material(obj, rim)
    elif "geo_tyre" in name:
        assign_single_material(obj, tire)
    elif any(token in name for token in ("ext_trim", "door_l_trim_colored", "door_r_trim_colored", "int_gold_trim", "int_zagato_special_metal")):
        assign_single_material(obj, trim)
    elif any(token in name for token in ("ext_glass", "windscreen", "glass_rear", "door_l_window", "door_r_window", "headlight_glass")):
        assign_single_material(obj, glass)
    elif any(token in name for token in ("gloss_roof", "gloss_rear", "carbon_difuser", "bumper_front_gloss")):
        assign_single_material(obj, carbon)
    elif any(token in name for token in ("lowbeam_lens", "highbeam_lens", "running_lights_front_refr", "running_lights_glass_smooth")):
        assign_single_material(obj, headlight)

# Ground plane.
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.015))
floor = bpy.context.object
floor.name = "AF_Studio_Floor"
floor_material = make_principled_material(
    "AF_Studio_Floor_Material",
    (0.009, 0.009, 0.011, 1.0),
    metallic=0.35,
    roughness=0.2,
    coat=0.25,
)
assign_single_material(floor, floor_material)

# Camera: front-left three-quarter view (front of the car is -Y).
camera_data = bpy.data.cameras.new("AF_Camera")
camera_data.lens = 72
camera_data.sensor_width = 36
camera = bpy.data.objects.new("AF_Camera", camera_data)
bpy.context.collection.objects.link(camera)
camera.location = (5.45, -8.45, 1.68)
point_at(camera, (0.0, -0.32, 0.56))
bpy.context.scene.camera = camera

# Large studio panels create long premium reflections instead of game-like highlights.
add_area("AF_Key_Softbox", (4.7, -3.8, 5.4), (0, -0.35, 0.7), 280, (0.88, 0.92, 1.0), 4.8, 1.4)
add_area("AF_Roof_Strip", (-0.4, -0.1, 6.2), (0, 0, 0.4), 340, (0.72, 0.82, 1.0), 5.5, 0.8)
add_area("AF_Rim_Strip", (-4.2, 0.8, 3.0), (0, 0.25, 0.65), 260, (0.48, 0.64, 1.0), 4.2, 0.55)
add_area("AF_Front_Fill", (-2.6, -4.8, 1.35), (0, -0.7, 0.6), 115, (0.58, 0.7, 1.0), 2.3, 1.2)
add_area("AF_Warm_Back", (3.2, 3.5, 2.15), (0, 0.45, 0.75), 120, (1.0, 0.42, 0.22), 3.0, 0.65)
add_spot("AF_Headlight_L", (0.73, -2.24, 0.65), (0.73, -8.0, 0.38))
add_spot("AF_Headlight_R", (-0.73, -2.24, 0.65), (-0.73, -8.0, 0.38))

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.film_transparent = False
scene.render.filepath = str(OUTPUT_RENDER)
scene.render.image_settings.color_mode = "RGBA"
scene.render.resolution_percentage = 100

scene.world.use_nodes = True
world_background = scene.world.node_tree.nodes.get("Background")
world_background.inputs["Color"].default_value = (0.0025, 0.0025, 0.0035, 1.0)
world_background.inputs["Strength"].default_value = 0.08

scene.view_settings.look = "AgX - Medium High Contrast"

# Subtle bloom in the render compositor.
scene.use_nodes = True
nodes = scene.node_tree.nodes
links = scene.node_tree.links
nodes.clear()
render_layers = nodes.new("CompositorNodeRLayers")
glare = nodes.new("CompositorNodeGlare")
glare.glare_type = "FOG_GLOW"
glare.quality = "HIGH"
glare.threshold = 1.35
glare.size = 6
composite = nodes.new("CompositorNodeComposite")
links.new(render_layers.outputs["Image"], glare.inputs["Image"])
links.new(glare.outputs["Image"], composite.inputs["Image"])

OUTPUT_BLEND.parent.mkdir(parents=True, exist_ok=True)
OUTPUT_RENDER.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT_BLEND), compress=True)
bpy.ops.render.render(write_still=True)

remaining_meshes = [obj for obj in bpy.data.objects if obj.type == "MESH" and obj != floor]
remaining_triangles = sum(len(obj.data.loop_triangles) for obj in remaining_meshes)
summary = {
    "source_meshes": len(original_meshes),
    "removed_meshes": len(removed),
    "remaining_car_meshes": len(remaining_meshes),
    "remaining_triangles": remaining_triangles,
    "output_blend": str(OUTPUT_BLEND),
    "output_render": str(OUTPUT_RENDER),
}
print("CAR_PREPARED=" + json.dumps(summary, ensure_ascii=False))
