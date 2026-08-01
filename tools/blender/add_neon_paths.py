import bpy
import json
import math
import os
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree


OUTPUT_BLEND = Path(os.environ.get("CAR_NEON_BLEND", r"D:\CAR\car-neon-prototype.blend"))
OUTPUT_RENDER = Path(os.environ.get("CAR_NEON_RENDER", r"D:\CAR\renders\neon-paths-test.png"))


def emission_material(name, color, strength):
    material = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Color"].default_value = color
    emission.inputs["Strength"].default_value = strength
    material.node_tree.links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return material


def setup_body_reveal():
    """Reveal the liquid-metal paint from the nose toward the rear of the car."""
    material = bpy.data.materials.get("AF_Liquid_Titanium")
    if not material:
        return None

    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputMaterial")
    mix = nodes.new("ShaderNodeMixShader")
    dark = nodes.new("ShaderNodeBsdfPrincipled")
    metal = nodes.new("ShaderNodeBsdfPrincipled")
    geometry = nodes.new("ShaderNodeNewGeometry")
    separate = nodes.new("ShaderNodeSeparateXYZ")
    threshold = nodes.new("ShaderNodeValue")
    subtract = nodes.new("ShaderNodeMath")
    ramp = nodes.new("ShaderNodeMapRange")

    threshold.name = "AF_Reveal_Threshold"
    threshold.label = "Animated reveal position"
    subtract.operation = "SUBTRACT"
    ramp.clamp = True
    ramp.interpolation_type = "SMOOTHERSTEP"
    ramp.inputs[1].default_value = -0.24
    ramp.inputs[2].default_value = 0.24
    ramp.inputs[3].default_value = 0.0
    ramp.inputs[4].default_value = 1.0

    dark.inputs["Base Color"].default_value = (0.0015, 0.0018, 0.0022, 1.0)
    dark.inputs["Metallic"].default_value = 0.28
    dark.inputs["Roughness"].default_value = 0.52
    if "Coat Weight" in dark.inputs:
        dark.inputs["Coat Weight"].default_value = 0.08

    metal.inputs["Base Color"].default_value = (0.035, 0.04, 0.048, 1.0)
    metal.inputs["Metallic"].default_value = 0.58
    metal.inputs["Roughness"].default_value = 0.25
    if "Coat Weight" in metal.inputs:
        metal.inputs["Coat Weight"].default_value = 0.55
    if "Coat Roughness" in metal.inputs:
        metal.inputs["Coat Roughness"].default_value = 0.12

    links.new(geometry.outputs["Position"], separate.inputs[0])
    links.new(threshold.outputs[0], subtract.inputs[0])
    links.new(separate.outputs["Y"], subtract.inputs[1])
    links.new(subtract.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], mix.inputs[0])
    links.new(dark.outputs["BSDF"], mix.inputs[1])
    links.new(metal.outputs["BSDF"], mix.inputs[2])
    links.new(mix.outputs[0], output.inputs["Surface"])

    for frame, value in ((1, -2.75), (24, -2.45), (55, -1.35), (85, -0.25), (115, 0.95), (145, 2.65)):
        threshold.outputs[0].default_value = value
        threshold.outputs[0].keyframe_insert(data_path="default_value", frame=frame)
    if material.node_tree.animation_data and material.node_tree.animation_data.action:
        for curve in material.node_tree.animation_data.action.fcurves:
            for point in curve.keyframe_points:
                point.interpolation = "LINEAR"
    return threshold


def animate_scene_reveal():
    # The studio wakes up slowly, while the headlights snap on as the first signal.
    light_levels = {
        "AF_Key_Softbox": 280,
        "AF_Roof_Strip": 340,
        "AF_Rim_Strip": 260,
        "AF_Front_Fill": 115,
        "AF_Warm_Back": 85,
    }
    for name, full_energy in light_levels.items():
        obj = bpy.data.objects.get(name)
        if not obj or obj.type != "LIGHT":
            continue
        for frame, multiplier in ((1, 0.08), (24, 0.12), (85, 0.55), (145, 1.0)):
            obj.data.energy = full_energy * multiplier
            obj.data.keyframe_insert(data_path="energy", frame=frame)

    for name in ("AF_Headlight_L", "AF_Headlight_R"):
        obj = bpy.data.objects.get(name)
        if not obj or obj.type != "LIGHT":
            continue
        for frame, energy in ((1, 0.0), (20, 0.0), (29, 360.0), (42, 260.0)):
            obj.data.energy = energy
            obj.data.keyframe_insert(data_path="energy", frame=frame)

    headlight = bpy.data.materials.get("AF_Headlight")
    if headlight and headlight.use_nodes:
        shader = next((node for node in headlight.node_tree.nodes if node.bl_idname == "ShaderNodeBsdfPrincipled"), None)
        if shader and "Emission Strength" in shader.inputs:
            socket = shader.inputs["Emission Strength"]
            for frame, strength in ((1, 0.0), (20, 0.0), (29, 9.0), (42, 5.0)):
                socket.default_value = strength
                socket.keyframe_insert(data_path="default_value", frame=frame)


def add_bezier_path(name, points, material, radius, collection):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 10
    curve.bevel_depth = radius
    curve.bevel_resolution = 4
    curve.resolution_u = 12
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for point, coordinate in zip(spline.bezier_points, points):
        point.co = coordinate
        point.handle_left_type = "AUTO"
        point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    collection.objects.link(obj)
    curve.materials.append(material)
    return obj


def wheel_arch(cx, cy, cz, radius, x, start_deg=10, end_deg=170, steps=9):
    points = []
    for index in range(steps):
        angle = math.radians(start_deg + (end_deg - start_deg) * index / (steps - 1))
        points.append((x, cy + math.cos(angle) * radius, cz + math.sin(angle) * radius))
    return points


def wheel_ring(cy, cz, radius, x, steps=18):
    points = []
    for index in range(steps):
        angle = math.radians(360 * index / (steps - 1))
        points.append((x, cy + math.cos(angle) * radius, cz + math.sin(angle) * radius))
    return points


def densify(points, subdivisions=6):
    dense = []
    for start, end in zip(points[:-1], points[1:]):
        for index in range(subdivisions):
            t = index / subdivisions
            dense.append(tuple(start[axis] * (1.0 - t) + end[axis] * t for axis in range(3)))
    dense.append(points[-1])
    return dense


surface_tokens = (
    "ext_body",
    "bonnet",
    "bumper_front",
    "door_l_paint",
    "door_r_paint",
    "gloss_roof",
    "gloss_rear",
    "headlight_glass",
    "carbon_difuser",
)
surface_objects = [
    obj for obj in bpy.data.objects
    if obj.type == "MESH" and any(token in obj.name.lower() for token in surface_tokens)
]
bvh_vertices = []
bvh_polygons = []
vertex_offset = 0
for obj in surface_objects:
    bvh_vertices.extend(obj.matrix_world @ vertex.co for vertex in obj.data.vertices)
    bvh_polygons.extend(tuple(vertex_offset + index for index in polygon.vertices) for polygon in obj.data.polygons)
    vertex_offset += len(obj.data.vertices)
surface_bvh = BVHTree.FromPolygons(bvh_vertices, bvh_polygons, all_triangles=False)


def project_top(points):
    fitted = []
    for x, y, z in points:
        location, normal, _, _ = surface_bvh.ray_cast(Vector((x, y, 3.0)), Vector((0.0, 0.0, -1.0)), 6.0)
        fitted.append(tuple(location + normal * 0.022) if location else (x, y, z))
    return fitted


def project_visible_side(points):
    fitted = []
    for x, y, z in points:
        location, normal, _, _ = surface_bvh.ray_cast(Vector((3.0, y, z)), Vector((-1.0, 0.0, 0.0)), 6.0)
        fitted.append(tuple(location + normal * 0.020) if location else (x, y, z))
    return fitted


for obj in list(bpy.data.objects):
    if obj.name.startswith("AF_Path_"):
        bpy.data.objects.remove(obj, do_unlink=True)

collection = bpy.data.collections.get("AF_Neon_Paths")
if not collection:
    collection = bpy.data.collections.new("AF_Neon_Paths")
    bpy.context.scene.collection.children.link(collection)

halo = emission_material("AF_Neon_Halo", (1.0, 0.006, 0.002, 1.0), 4.0)
core = emission_material("AF_Neon_Core", (1.0, 0.34, 0.22, 1.0), 20.0)
setup_body_reveal()
animate_scene_reveal()

# Hand-authored feature paths follow the actual Zagato proportions in the cleaned scene.
paths = {
    "hood_left": project_top([
        (0.64, -1.94, 0.79),
        (0.55, -1.71, 0.90),
        (0.46, -1.44, 0.98),
        (0.38, -1.16, 1.04),
        (0.31, -0.88, 1.08),
    ]),
    "hood_right": project_top([
        (-0.64, -1.94, 0.79),
        (-0.55, -1.71, 0.90),
        (-0.46, -1.44, 0.98),
        (-0.38, -1.16, 1.04),
        (-0.31, -0.88, 1.08),
    ]),
    "headlight_left": project_top([
        (0.27, -2.17, 0.65),
        (0.46, -2.21, 0.67),
        (0.66, -2.16, 0.69),
        (0.85, -2.02, 0.69),
    ]),
    "roof_visible": project_top([
        (0.52, -0.58, 1.15),
        (0.64, -0.48, 1.22),
        (0.72, -0.13, 1.30),
        (0.78, 0.32, 1.29),
        (0.82, 0.76, 1.20),
        (0.88, 1.12, 1.03),
    ]),
    "shoulder_visible": project_visible_side([
        (0.94, -1.12, 0.80),
        (0.98, -0.68, 0.79),
        (0.99, -0.16, 0.80),
        (1.00, 0.42, 0.79),
        (0.98, 0.96, 0.76),
        (0.94, 1.56, 0.69),
        (0.86, 1.98, 0.61),
    ]),
    "lower_visible": project_visible_side([
        (0.98, -1.00, 0.30),
        (1.00, -0.43, 0.27),
        (1.00, 0.20, 0.25),
        (0.98, 0.80, 0.26),
    ]),
    "front_arch": project_visible_side(wheel_arch(0.0, -1.4746, 0.3676, 0.435, 1.005, 8, 172, 11)),
    "rear_arch": project_visible_side(wheel_arch(0.0, 1.4174, 0.3650, 0.435, 1.005, 8, 172, 11)),
    "front_rim": wheel_ring(-1.4746, 0.3676, 0.285, 0.975, 22),
}

created = []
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
for path_index, key in enumerate(path_order):
    points = paths[key]
    # The halo is wider and red; the white-hot core keeps the neon premium and sharp.
    halo_obj = add_bezier_path(f"AF_Path_{key}_Halo", points, halo, 0.0055, collection)
    core_obj = add_bezier_path(f"AF_Path_{key}_Core", points, core, 0.0017, collection)
    for path_obj in (halo_obj, core_obj):
        start_frame = 1 + path_index * 12
        end_frame = 38 + path_index * 12
        trail_start = start_frame + (17 if path_obj is halo_obj else 14)
        trail_end = start_frame + (57 if path_obj is halo_obj else 49)
        path_obj.data.bevel_factor_end = 0.0
        path_obj.data.keyframe_insert(data_path="bevel_factor_end", frame=start_frame)
        path_obj.data.bevel_factor_end = 1.0
        path_obj.data.keyframe_insert(data_path="bevel_factor_end", frame=end_frame)
        path_obj.data.bevel_factor_start = 0.0
        path_obj.data.keyframe_insert(data_path="bevel_factor_start", frame=trail_start)
        path_obj.data.bevel_factor_start = 1.0
        path_obj.data.keyframe_insert(data_path="bevel_factor_start", frame=trail_end)
    created.extend((halo_obj, core_obj))

# Make the studio accents support the neon instead of competing with it.
warm_back = bpy.data.objects.get("AF_Warm_Back")
if warm_back and warm_back.type == "LIGHT":
    warm_back.data.color = (1.0, 0.015, 0.006)
    warm_back.data.energy = 85

scene = bpy.context.scene
scene.render.filepath = str(OUTPUT_RENDER)
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = max(25, min(100, int(os.environ.get("CAR_RENDER_PERCENT", "100"))))
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "8"
scene.render.image_settings.compression = 35
scene.render.film_transparent = False
scene.render.fps = 30

if scene.use_nodes:
    glare = next((node for node in scene.node_tree.nodes if node.bl_idname == "CompositorNodeGlare"), None)
    if glare:
        glare.threshold = 0.75
        glare.size = 7

scene.frame_start = 1
scene.frame_end = 150
scene.frame_set(int(os.environ.get("CAR_NEON_FRAME", "100")))

OUTPUT_BLEND.parent.mkdir(parents=True, exist_ok=True)
OUTPUT_RENDER.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT_BLEND), compress=True)
bpy.ops.render.render(write_still=True)

print("NEON_PATHS=" + json.dumps({
    "logical_paths": len(paths),
    "curve_objects": len(created),
    "output_blend": str(OUTPUT_BLEND),
    "output_render": str(OUTPUT_RENDER),
}, ensure_ascii=False))
