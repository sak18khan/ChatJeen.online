import os
import sys
from google.cloud import pubsub_v1
from google.api_core.exceptions import AlreadyExists
from dotenv import load_dotenv

load_dotenv()

def setup_pubsub():
    project_id = os.getenv("GOOGLE_CLOUD_PROJECT")
    push_endpoint = os.getenv("PUSH_ENDPOINT_URL")

    if not project_id:
        print("Error: GOOGLE_CLOUD_PROJECT environment variable not set.")
        sys.exit(1)
        
    if not push_endpoint:
        print("Error: PUSH_ENDPOINT_URL environment variable not set.")
        sys.exit(1)

    publisher = pubsub_v1.PublisherClient()
    subscriber = pubsub_v1.SubscriberClient()

    topic_id = "chatjeen-messages"
    subscription_id = "chatjeen-messages-push-sub"

    topic_path = publisher.topic_path(project_id, topic_id)
    subscription_path = subscriber.subscription_path(project_id, subscription_id)

    # Create Topic
    try:
        topic = publisher.create_topic(request={"name": topic_path})
        print(f"Created topic: {topic.name}")
    except AlreadyExists:
        print(f"Topic {topic_path} already exists.")

    # Create Push Subscription
    push_config = pubsub_v1.types.PushConfig(push_endpoint=push_endpoint)
    try:
        subscription = subscriber.create_subscription(
            request={
                "name": subscription_path,
                "topic": topic_path,
                "push_config": push_config,
            }
        )
        print(f"Created push subscription: {subscription.name}")
        print(f"Push endpoint: {subscription.push_config.push_endpoint}")
    except AlreadyExists:
        print(f"Subscription {subscription_path} already exists.")
        
        # Optionally update push config if it already exists
        subscriber.modify_push_config(
            request={
                "subscription": subscription_path,
                "push_config": push_config,
            }
        )
        print(f"Updated push subscription endpoint to: {push_endpoint}")

if __name__ == "__main__":
    setup_pubsub()
