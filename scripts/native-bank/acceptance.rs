use lapis_plugin_jobs::{ExecutionLimits, JobHost, execute_value};
use serde_json::{Value, json};
use std::sync::{Arc, Mutex};

struct Host {
    requests: Mutex<Vec<Value>>,
    status: u16,
    transactions: bool,
}
impl JobHost for Host {
    fn invoke(&self, action: &str, input: Value) -> Result<Value, String> {
        assert_eq!(action, "network.request");
        assert_eq!(input["credential"], "api-key");
        assert_eq!(input["method"], "GET");
        assert_eq!(input["headers"], json!({"accept":"application/json"}));
        self.requests.lock().unwrap().push(input);
        let data = if self.transactions {
            json!({"transactions":[
                {"id":"posted", "date":"2026-11-28", "amount":"-1,234.50", "currency":"gbp"},
                {"id":"pending", "date":"2026-11-29", "amount":"2", "isPending":true},
                {"id":"invalid", "date":"bad", "amount":"2"}
            ]})
        } else {
            json!({"accounts":[{"id":1,"name":"Current"}]})
        };
        Ok(json!({"status":self.status,"body":data.to_string(),"headers":{}}))
    }
    fn cancelled(&self) -> bool {
        false
    }
}
fn evaluate(action: &str, status: u16) -> (Result<Value, String>, Arc<Host>) {
    let source =
        std::fs::read_to_string(std::env::var("LAPIS_NATIVE_BANK_MODULE").unwrap()).unwrap();
    let host = Arc::new(Host {
        requests: Mutex::new(Vec::new()),
        status,
        transactions: action == "sync",
    });
    let value = execute_value(
        &source,
        &json!({
            "action":action,"sourceId":"bank-one","now":"2026-11-30T12:00:00.000Z",
            "accountId":"one/two","sourceAccount":"Assets:Bank",
            "checkpoint":{"lastSyncedAt":"2026-11-29T00:00:00.000Z"}
        }),
        host.clone(),
        ExecutionLimits::default(),
    );
    (value, host)
}
#[test]
fn native_bundle_discovers_without_ambient_web_or_secret_apis() {
    let (result, host) = evaluate("discover", 200);
    assert_eq!(result.unwrap(), json!([{"id":"1","name":"Current"}]));
    assert_eq!(
        host.requests.lock().unwrap()[0]["url"],
        "https://www.lunchflow.app/api/v1/accounts"
    );
}
#[test]
fn native_bundle_reuses_normalization_and_checkpoint_algorithms() {
    let (result, host) = evaluate("sync", 200);
    let result = result.unwrap();
    assert_eq!(
        result["transactions"][0]["transaction"]["amount"],
        "-1234.50"
    );
    assert_eq!(result["transactions"][0]["transaction"]["currency"], "GBP");
    assert_eq!(
        result["transactions"][1]["transaction"]["status"],
        "pending"
    );
    assert_eq!(result["transactions"][2]["ok"], false);
    assert_eq!(result["importIds"][0], "bank-one:one/two:posted");
    assert_eq!(result["importIds"][2], Value::Null);
    assert_eq!(result["records"][2]["date"], "bad");
    assert_eq!(
        result["checkpoint"]["lastSyncedAt"],
        "2026-11-30T12:00:00.000Z"
    );
    assert_eq!(result["checkpoint"]["lastStartDate"], "2026-11-22");
    assert_eq!(
        host.requests.lock().unwrap()[0]["url"],
        "https://www.lunchflow.app/api/v1/accounts/one%2Ftwo/transactions?start_date=2026-11-22&include_pending=true"
    );
}
#[test]
fn native_bundle_refuses_unknown_actions_and_failed_provider_calls() {
    let (result, host) = evaluate("write", 200);
    assert!(result.is_err());
    assert!(host.requests.lock().unwrap().is_empty());
    assert!(evaluate("sync", 401).0.is_err());
}
