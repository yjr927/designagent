import io
import json
import unittest
from email.message import Message
from unittest.mock import Mock, patch
from threading import BoundedSemaphore
from types import SimpleNamespace

import openai_service as api
from server import Handler

PNG = "data:image/png;base64,iVBORw0KGgoAAA=="

class ServiceTests(unittest.TestCase):
    def test_design_routes_references_and_returns_only_editable_fields(self):
        result = {"status":"completed","output":[{"type":"message","content":[{
            "type":"output_text","text":json.dumps({"changes":[{"field":"title","value":"New form"}]})}]}]}
        send = Mock(return_value=result)
        body = {"context":{"fields":{"title":{"type":"text"}},"brief":"Revise title"},"references":[PNG]}
        self.assertEqual(api.design(body,"test",send)["changes"][0]["value"],"New form")
        _,route,payload = send.call_args.args
        self.assertEqual(route,"responses")
        self.assertFalse(payload["store"])
        self.assertEqual(payload["input"][0]["content"][1]["type"],"input_image")
        self.assertTrue(payload["text"]["format"]["strict"])

    def test_incomplete_design_does_not_apply(self):
        send = Mock(return_value={"status":"incomplete"})
        with self.assertRaises(api.ServiceError):
            api.design({"context":{"fields":{"title":"text"}}},"test",send)

    def test_image_sheet_request_uses_all_drafts_and_references(self):
        send=Mock(return_value={"data":[{"b64_json":PNG.split(",")[1]}]})
        body={"sketches":[PNG,PNG],"references":[PNG],"style":"Round lines"}
        self.assertEqual(api.icons(body,"test",send)["sheet"],PNG)
        _,route,payload=send.call_args.args
        self.assertEqual(route,"images/edits")
        self.assertEqual(len(payload["images"]),3)
        self.assertEqual(payload["n"],1)

    def test_invalid_references_rejected_before_generation(self):
        send=Mock()
        for refs in ([],["https://example.org/image.png"],[PNG]*4):
            with self.assertRaises(api.ServiceError):
                api.icons({"sketches":refs},"test",send)
        send.assert_not_called()

    def handler(self, body=None):
        h=Handler.__new__(Handler)
        h.server=SimpleNamespace(key="test-key",token="test-session",slot=BoundedSemaphore(1),
                                 origins={"http://localhost:8000"})
        h.path="/api/design"
        h.headers=Message()
        for key,value in {"Origin":"http://localhost:8000","Authorization":"Bearer test-session",
                          "Content-Type":"application/json"}.items():
            h.headers[key]=value
        data=json.dumps(body or {"context":{}}).encode()
        h.headers["Content-Length"]=str(len(data))
        h.rfile=io.BytesIO(data)
        h.connection=Mock()
        h.reply=Mock()
        return h

    def test_private_route_and_status(self):
        h=self.handler()
        del h.headers["Authorization"]
        h.do_POST()
        self.assertEqual(h.reply.call_args.args[0],403)
        h.path="/api/status"
        h.do_GET()
        state=h.reply.call_args.args[1]
        self.assertFalse(state["paired"])
        self.assertNotIn("test-key",json.dumps(state))
        self.assertNotIn("test-session",json.dumps(state))

    def test_response_and_failure_release_request_slot(self):
        h=self.handler()
        with patch("server.design",side_effect=api.ServiceError(502,"OpenAI rejected the request.")):
            h.do_POST()
        self.assertEqual(h.reply.call_args.args[0],502)
        h.rfile.seek(0)
        with patch("server.design",return_value={"changes":[]}) as send:
            h.do_POST()
        self.assertEqual(h.reply.call_args.args,(200,{"changes":[]}))
        send.assert_called_once()

if __name__=="__main__":
    unittest.main()

