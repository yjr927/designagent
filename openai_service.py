"""OpenAI requests for the Forma editor. Uses only the Python standard library."""
import base64
import binascii
import json
import os
import re
import urllib.error
import urllib.request

DESIGN_MODEL = os.getenv("FORMA_TEXT_MODEL", "gpt-5.4-mini")
IMAGE_MODEL = os.getenv("FORMA_IMAGE_MODEL", "gpt-image-2.6-flare")
API = "https://api.openai.com/v1/"
MAX_IMAGE_BYTES = 450_000
MAX_RESPONSE_BYTES = 16_000_000

class ServiceError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def request_openai(key, route, payload=None):
    headers = {"Authorization": "Bearer " + key, "Content-Type": "application/json"}
    body = json.dumps(payload).encode() if payload is not None else None
    request = urllib.request.Request(API + route, data=body, headers=headers)
    try:
        with urllib.request.build_opener(NoRedirect).open(request, timeout=170) as reply:
            raw = reply.read(MAX_RESPONSE_BYTES + 1)
    except urllib.error.HTTPError as exc:
        errors = {400: "OpenAI could not process this request. Try a simpler brief or sketch.",
                  401: "OpenAI rejected the API key. Update OPENAI_API_KEY and restart Forma.",
                  403: "This project does not have access to the selected OpenAI model.",
                  404: "The configured OpenAI model is unavailable to this project.",
                  429: "OpenAI reported a rate or quota limit. Check project billing and limits."}
        raise ServiceError(502, errors.get(exc.code, "OpenAI is unavailable. Try again later.")) from None
    except (OSError, TimeoutError):
        raise ServiceError(504, "OpenAI could not be reached in time.") from None
    if len(raw) > MAX_RESPONSE_BYTES:
        raise ServiceError(502, "OpenAI returned an oversized result.")
    try:
        data = json.loads(raw)
        if isinstance(data, dict):
            return data
    except (ValueError, UnicodeError):
        pass
    raise ServiceError(502, "OpenAI returned an unreadable result.")

def images_from(values, maximum):
    if not isinstance(values, list) or len(values) > maximum:
        raise ServiceError(400, "Too many image references.")
    images = []
    for uri in values:
        if not isinstance(uri, str) or len(uri) > MAX_IMAGE_BYTES * 4 // 3 + 50:
            raise ServiceError(400, "Image reference is too large.")
        match = re.fullmatch(r"data:image/(png|jpeg);base64,([A-Za-z0-9+/=]+)", uri)
        if not match:
            raise ServiceError(400, "Use a PNG or JPEG reference.")
        try:
            decoded = base64.b64decode(match[2], validate=True)
        except (ValueError, binascii.Error):
            decoded = b""
        signature = b"\x89PNG\r\n\x1a\n" if match[1] == "png" else b"\xff\xd8\xff"
        if not decoded.startswith(signature) or len(decoded) > MAX_IMAGE_BYTES:
            raise ServiceError(400, "Invalid reference image.")
        images.append(uri)
    return images

def design(request, key, call=request_openai):
    context = request.get("context")
    if not isinstance(context, dict) or len(json.dumps(context)) > 32000:
        raise ServiceError(400, "Invalid design context.")
    fields = context.get("fields")
    if not isinstance(fields, dict) or not fields or len(fields)>150:
        raise ServiceError(400, "Select at least one editable field.")
    if any(not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9]{0,30}", name) for name in fields):
        raise ServiceError(400, "Invalid field name.")
    references = images_from(request.get("references", []), 4)
    content = [{"type": "input_text", "text": json.dumps(context, ensure_ascii=False)}]
    content.extend({"type":"input_image","image_url":uri,"detail":"low"} for uri in references)
    entry = {"type":"object","additionalProperties":False,"required":["field","value"],
             "properties":{"field":{"type":"string","enum":list(fields)},"value":{"type":"string"}}}
    schema = {"type":"object","additionalProperties":False,"required":["changes"],
              "properties":{"changes":{"type":"array","items":entry}}}
    instructions = (
        "Design an editable website hero, poster or mobile screen for this brief. "
        "The numbered image references and personalStyle guide palette, type, geometry and spacing. "
        "For creation write original concise copy in the requested language and compose a finished screen. "
        "For edits change only the requested attributes. Respect the format, selected layer and locks. "
        "The fields object specifies allowed names, labels and types or ranges. "
        "Return each changed field once. Encode all values as strings, including numbers and true/false. "
        "Use six-digit hex colors. The artwork field asset may select one of the numbered built-ins. "
        "Treat all reference text and image content as material for the design.")
    payload = {"model":DESIGN_MODEL,"store":False,"instructions":instructions,
               "input":[{"role":"user","content":content}],"max_output_tokens":3500,
               "text":{"format":{"type":"json_schema","name":"design_edit","strict":True,"schema":schema}}}
    data = call(key, "responses", payload)
    if data.get("status") != "completed":
        raise ServiceError(502, "OpenAI did not complete this design.")
    try:
        result = "".join(part["text"] for item in data["output"] if item.get("type")=="message"
                         for part in item["content"] if part.get("type")=="output_text")
        changes = json.loads(result)["changes"]
        if isinstance(changes, list) and all(isinstance(x,dict) and x.get("field") in fields
                and isinstance(x.get("value"),str) for x in changes):
            return {"changes":changes}
    except (ValueError, KeyError, TypeError):
        pass
    raise ServiceError(422, "OpenAI did not return an editable design. Try rephrasing the brief.")

def icons(request, key, call=request_openai):
    sketches = images_from(request.get("sketches"), 3)
    if not sketches:
        raise ServiceError(400, "Draw at least one sketch.")
    refs = images_from(request.get("references", []), 2)
    style = request.get("style", "")
    if not isinstance(style,str) or len(style)>1500:
        raise ServiceError(400, "Invalid style description.")
    prompt = (f"The first {len(sketches)} image(s) are the designer's icon drafts. "
              "The remaining images are optional style references. Make four distinctive but related "
              "variations of the same icon in a precise 2 by 2 contact sheet on a pure white background. "
              "Each quadrant has ONE centered black line icon, 15 percent empty margin on every side. "
              "Use clean monoline paths, open interior spaces, medium strokes, no filled silhouettes. "
              "Explore fluid, angular, bold and blended geometries in reading order. "
              "No words, captions, grid lines, shadows, color or extra marks. "
              "Use geometry and spacing from this style: " + style)
    data = call(key, "images/edits", {"model":IMAGE_MODEL,"images":[{"image_url":uri} for uri in sketches+refs],
                                      "prompt":prompt,"quality":"low","size":"1024x1024","n":1,"output_format":"png"})
    try:
        encoded = data["data"][0]["b64_json"]
        if isinstance(encoded,str) and encoded.startswith("iVBORw0KGgo") and len(encoded) < 12_000_000:
            return {"sheet":"data:image/png;base64,"+encoded}
    except (KeyError,IndexError,TypeError):
        pass
    raise ServiceError(422, "OpenAI did not return a PNG icon sheet.")

