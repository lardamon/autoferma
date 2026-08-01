import bpy
import json
import os
from pathlib import Path
from mathutils import Vector


def mesh_stats(obj):
    mesh = obj.data
    loop_triangles = len(mesh.loop_triangles)
    if loop_triangles == 0 and len(mesh.polygons):
        mesh.calc_loop_triangles()
        loop_triangles = len(mesh.loop_triangles)
    world_corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    world_min = Vector((
        min(v.x for v in world_corners),
        min(v.y for v in world_corners),
        min(v.z for v in world_corners),
    ))
    world_max = Vector((
        max(v.x for v in world_corners),
        max(v.y for v in world_corners),
        max(v.z for v in world_corners),
    ))
    return {
        "vertices": len(mesh.vertices),
        "edges": len(mesh.edges),
        "polygons": len(mesh.polygons),
        "triangles": loop_triangles,
        "materials": [slot.material.name if slot.material else None for slot in obj.material_slots],
        "dimensions": [round(value, 4) for value in obj.dimensions],
        "world_center": [round(value, 5) for value in (world_min + world_max) * 0.5],
        "hidden_render": obj.hide_render,
    }


def parent_path(obj):
    names = []
    current = obj.parent
    while current is not None:
        names.append(current.name)
        current = current.parent
    return list(reversed(names))


report = {
    "blender_version": bpy.app.version_string,
    "scene_file": bpy.data.filepath,
    "scene_name": bpy.context.scene.name,
    "render_engine": bpy.context.scene.render.engine,
    "objects": [],
    "materials": [],
    "images": [],
    "collections": [collection.name for collection in bpy.data.collections],
}

for obj in bpy.data.objects:
    item = {
        "name": obj.name,
        "type": obj.type,
        "collection": [collection.name for collection in obj.users_collection],
        "parent": obj.parent.name if obj.parent else None,
        "parent_path": parent_path(obj),
        "children": len(obj.children),
    }
    if obj.type == "MESH":
        item.update(mesh_stats(obj))
    report["objects"].append(item)

for material in bpy.data.materials:
    report["materials"].append({
        "name": material.name,
        "use_nodes": material.use_nodes,
        "blend_method": getattr(material, "surface_render_method", None),
        "users": material.users,
    })

for image in bpy.data.images:
    report["images"].append({
        "name": image.name,
        "source": image.source,
        "filepath": image.filepath,
        "packed": image.packed_file is not None,
        "size": list(image.size),
    })

report["summary"] = {
    "object_count": len(report["objects"]),
    "mesh_count": sum(1 for item in report["objects"] if item["type"] == "MESH"),
    "light_count": sum(1 for item in report["objects"] if item["type"] == "LIGHT"),
    "camera_count": sum(1 for item in report["objects"] if item["type"] == "CAMERA"),
    "total_vertices": sum(item.get("vertices", 0) for item in report["objects"]),
    "total_triangles": sum(item.get("triangles", 0) for item in report["objects"]),
    "material_count": len(report["materials"]),
    "image_count": len(report["images"]),
}

mesh_objects = [obj for obj in bpy.data.objects if obj.type == "MESH"]
if mesh_objects:
    corners = [obj.matrix_world @ Vector(corner) for obj in mesh_objects for corner in obj.bound_box]
    minimum = Vector((min(v.x for v in corners), min(v.y for v in corners), min(v.z for v in corners)))
    maximum = Vector((max(v.x for v in corners), max(v.y for v in corners), max(v.z for v in corners)))
    report["summary"]["bounds_min"] = [round(v, 4) for v in minimum]
    report["summary"]["bounds_max"] = [round(v, 4) for v in maximum]
    report["summary"]["bounds_size"] = [round(v, 4) for v in maximum - minimum]
    report["summary"]["bounds_center"] = [round(v, 4) for v in (minimum + maximum) * 0.5]

output_path = Path(
    os.environ.get(
        "CAR_REPORT_PATH",
        str(Path(bpy.data.filepath).with_name("scene-report.json")),
    )
)
output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
print("SCENE_REPORT=" + json.dumps(report["summary"], ensure_ascii=False))
print("SCENE_REPORT_PATH=" + str(output_path))
